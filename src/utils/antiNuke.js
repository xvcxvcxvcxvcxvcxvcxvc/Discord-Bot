const { AuditLogEvent, EmbedBuilder, PermissionsBitField, PermissionFlagsBits } = require("discord.js");
const SecurityConfig = require("../database/models/securityConfig");

const activity = new Map();
const AUDIT_LOG_MAX_AGE = 15_000;
const AUDIT_LOG_ATTEMPTS = 3;
const AUDIT_LOG_RETRY_DELAY = 350;
const MAX_ACTIVITY_KEYS = 5000;

function recordActivity(map, key, now, windowMs) {
  // Bound this in-memory map so unique executors cannot accumulate forever.
  for (const [activityKey, entry] of map) {
    const entryWindow = Number(entry.windowMs) || windowMs;
    if (now - entry.startedAt > entryWindow * 2) map.delete(activityKey);
  }

  const previous = map.get(key);
  const recent = previous
    && previous.windowMs === windowMs
    && now - previous.startedAt <= windowMs
      ? previous
      : { startedAt: now, count: 0, alerted: false, windowMs };
  recent.count += 1;
  map.set(key, recent);

  while (map.size > MAX_ACTIVITY_KEYS) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
  return recent;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function findAuditEntry(guild, targetId, auditType) {
  for (let attempt = 0; attempt < AUDIT_LOG_ATTEMPTS; attempt += 1) {
    const logs = await guild.fetchAuditLogs({ type: auditType, limit: 10 }).catch(() => null);
    const now = Date.now();
    const entry = logs?.entries.find((item) => {
      const age = now - item.createdTimestamp;
      return item.target?.id === targetId && age >= 0 && age <= AUDIT_LOG_MAX_AGE;
    });

    if (entry) return entry;
    if (attempt < AUDIT_LOG_ATTEMPTS - 1) await sleep(AUDIT_LOG_RETRY_DELAY);
  }
  return null;
}

async function handleDestructiveEvent(client, guild, target, auditType, actionLabel) {
  if (!guild?.id || !target?.id) return;

  try {
    const config = await SecurityConfig.findOne({ Guild: guild.id }).lean();
    if (config?.AntiNuke !== true) return;

    const botMember = guild.members.me;
    if (!botMember?.permissions?.has(PermissionsBitField.Flags.ViewAuditLog)) return;

    const entry = await findAuditEntry(guild, target.id, auditType);
    const executor = entry?.executor;
    if (!executor || executor.id === guild.ownerId || executor.id === client.user?.id) return;

    const now = Date.now();
    const windowMs = Math.max(5, Math.min(60, Number(config.AntiNukeWindow) || 10)) * 1000;
    const key = String(guild.id) + ":" + String(executor.id);
    const recent = recordActivity(activity, key, now, windowMs);
    const threshold = Math.max(2, Math.min(10, Number(config.AntiNukeThreshold) || 3));
    if (recent.count < threshold || recent.alerted) return;

    let channel = config.SecurityLogChannel
      ? await guild.channels.fetch(config.SecurityLogChannel).catch(() => null)
      : null;

    const canSend = (candidate) =>
      candidate?.isTextBased?.() &&
      typeof candidate.send === "function" &&
      candidate.permissionsFor?.(botMember)?.has([
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.EmbedLinks,
      ]);

    if (!canSend(channel)) {
      channel = await Promise.resolve(client.getLogs(guild.id)).catch(() => null);
    }
    if (!canSend(channel)) {
      console.warn("[STRANGLE ANTINUKE] No accessible alert channel is configured for guild " + guild.id + ".");
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0x777777)
      .setTitle("Security alert · Anti-Nuke")
      .setDescription("An administrator or moderator triggered the destructive-action threshold. Executor: " + (executor.tag || executor.username) + " (" + executor.id + ").")
      .addFields(
        { name: "Activity", value: String(actionLabel).slice(0, 100), inline: true },
        { name: "Actions detected", value: String(recent.count), inline: true },
        { name: "Threshold", value: String(threshold), inline: true },
        { name: "Detection window", value: String(Math.round(windowMs / 1000)) + " seconds", inline: true },
        { name: "Response", value: "Alert only. No member was automatically punished and no permissions were changed.", inline: false },
      )
      .setTimestamp();

    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
    recent.alerted = true;
    mapSetActivity(key, recent);
  } catch (error) {
    console.error("[STRANGLE] Anti-Nuke detection failed:", error);
  }
}

function mapSetActivity(key, record) {
  activity.set(key, record);
}

module.exports = {
  handleDestructiveEvent,
  recordActivity,
  findAuditEntry,
  _activity: activity,
};

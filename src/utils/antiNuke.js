const { AuditLogEvent, EmbedBuilder, PermissionsBitField } = require("discord.js");
const SecurityConfig = require("../database/models/securityConfig");

const activity = new Map();
const AUDIT_LOG_MAX_AGE = 15_000;

function recordActivity(map, key, now, windowMs) {
  const previous = map.get(key);
  const recent = previous && now - previous.startedAt <= windowMs
    ? previous
    : { startedAt: now, count: 0, alerted: false };
  recent.count += 1;
  map.set(key, recent);
  return recent;
}

async function handleDestructiveEvent(client, guild, target, auditType, actionLabel) {
  try {
    const config = await SecurityConfig.findOne({ Guild: guild.id }).lean();
    if (!config?.AntiNuke) return;

    if (!guild.members.me?.permissions.has(PermissionsBitField.Flags.ViewAuditLog)) return;

    const logs = await guild.fetchAuditLogs({ type: auditType, limit: 5 }).catch(() => null);
    const entry = logs?.entries.find((item) =>
      item.target?.id === target.id &&
      Date.now() - item.createdTimestamp <= AUDIT_LOG_MAX_AGE
    );
    const executor = entry?.executor;
    if (!executor || executor.id === guild.ownerId || executor.id === client.user.id) return;

    const now = Date.now();
    const windowMs = Math.max(5, Math.min(60, Number(config.AntiNukeWindow) || 10)) * 1000;
    const key = `${guild.id}:${executor.id}`;
    const recent = recordActivity(activity, key, now, windowMs);

    const threshold = Math.max(2, Math.min(10, Number(config.AntiNukeThreshold) || 3));
    if (recent.count < threshold || recent.alerted) return;
    recent.alerted = true;

    let channel = config.SecurityLogChannel
      ? await guild.channels.fetch(config.SecurityLogChannel).catch(() => null)
      : null;
    if (!channel?.isTextBased()) {
      channel = await Promise.resolve(client.getLogs(guild.id)).catch(() => null);
    }
    if (!channel?.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(0x777777)
      .setTitle("Security alert · Anti-Nuke")
      .setDescription(`**${executor.tag || executor.username}** (${executor.id}) triggered the configured destructive-action threshold.`)
      .addFields(
        { name: "Activity", value: actionLabel, inline: true },
        { name: "Actions detected", value: String(recent.count), inline: true },
        { name: "Threshold", value: String(threshold), inline: true },
        { name: "Detection window", value: `${Math.round(windowMs / 1000)} seconds`, inline: true },
        { name: "Response", value: "Alert only — no member was automatically punished.", inline: false },
      )
      .setTimestamp();

    await channel.send({ embeds: [embed] }).catch(() => null);
  } catch (error) {
    console.error("[STRANGLE] Anti-Nuke detection failed:", error);
  }
}

module.exports = {
  handleDestructiveEvent,
  recordActivity,
  _activity: activity,
};

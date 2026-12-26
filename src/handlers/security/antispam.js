const Discord = require("discord.js");
const Functions = require("../../database/models/functions");

const usersMap = new Map();
const LIMIT = 5;
const WINDOW = 10_000;
const BURST_GAP = 3_000;
const WARNING_COOLDOWN = 5_000;

function recordSpamMessage(map, key, now) {
  const previous = map.get(key);
  const withinBurst = previous && now - previous.lastMessageAt <= BURST_GAP;
  const record = {
    count: withinBurst ? previous.count + 1 : 1,
    lastMessageAt: now,
    warnedAt: previous?.warnedAt || 0,
    timer: null,
  };

  if (previous?.timer) clearTimeout(previous.timer);
  record.timer = setTimeout(() => {
    if (map.get(key) === record) map.delete(key);
  }, WINDOW);
  record.timer.unref?.();
  map.set(key, record);
  return record;
}

async function sendWarning(message, client) {
  const warning = await message.channel.send({
    content: message.author.toString(),
    embeds: [
      new Discord.EmbedBuilder()
        .setColor(client.config.colors.normal)
        .setTitle("STRANGLE  /  AUTOMOD")
        .setDescription("Please slow down. Rapid repeated messages are not allowed in this server."),
    ],
    allowedMentions: { users: [message.author.id], parse: [] },
  }).catch(() => null);

  if (warning) {
    const timer = setTimeout(() => warning.delete().catch(() => null), 5_000);
    timer.unref?.();
  }
}

module.exports = (client) => {
  client.on(Discord.Events.MessageCreate, async (message) => {
    if (!message?.guild || !message.author || message.author.bot || message.webhookId) return;
    if (message.partial || !message.deletable) return;

    try {
      const settings = await Functions.findOne({ Guild: message.guild.id })
        .lean()
        .cache("60 seconds")
        .exec();
      if (settings?.AntiSpam !== true) return;

      // A user's burst in one server must not count toward their activity in
      // another server. Include both IDs in the in-memory key.
      const key = message.guild.id + ":" + message.author.id;
      const record = recordSpamMessage(usersMap, key, message.createdTimestamp || Date.now());
      if (record.count < LIMIT) return;

      await message.delete().catch((error) => {
        console.warn("[STRANGLE ANTISPAM] Could not remove a spam message:", error?.message || error);
      });

      const now = Date.now();
      if (now - record.warnedAt >= WARNING_COOLDOWN) {
        record.warnedAt = now;
        usersMap.set(key, record);
        await sendWarning(message, client);
      }
    } catch (error) {
      console.error("[STRANGLE ANTISPAM] Message check failed:", error);
    }
  });
};

module.exports.recordSpamMessage = recordSpamMessage;
module.exports._usersMap = usersMap;

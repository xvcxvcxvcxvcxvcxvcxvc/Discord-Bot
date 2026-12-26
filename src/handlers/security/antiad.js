const Discord = require("discord.js");
const Functions = require("../../database/models/functions");
const ChannelList = require("../../database/models/channelList");
const { detectAutoModViolation } = require("../../utils/autoMod");

const EXEMPT_PERMISSION = Discord.PermissionFlagsBits.ManageMessages;

async function checkMessage(client, message) {
  if (!message?.guild || message.author?.bot || message.webhookId) return;
  if (!message.channel?.isTextBased?.() || typeof message.channel.send !== "function") return;

  try {
    const [settings, channelConfig] = await Promise.all([
      Functions.findOne({ Guild: message.guild.id }).lean().cache("60 seconds").exec(),
      ChannelList.findOne({ Guild: message.guild.id }).lean().cache("60 seconds").exec(),
    ]);

    const violation = detectAutoModViolation(message.content, settings);
    if (!violation) return;

    const allowedChannels = Array.isArray(channelConfig?.Channels) ? channelConfig.Channels : [];
    if (allowedChannels.includes(message.channel.id)) return;

    let member = message.member;
    if (!member) member = await message.guild.members.fetch(message.author.id).catch(() => null);
    if (!member || member.permissions.has(EXEMPT_PERMISSION) || !message.deletable) return;

    try {
      await message.delete();
    } catch (error) {
      console.warn("[STRANGLE AUTOMOD] Could not remove a blocked link:", error?.message || error);
      return;
    }

    const label = violation === "invite"
      ? "Discord invites are not allowed in this server."
      : "Links are not allowed in this server.";

    const warning = await message.channel.send({
      content: message.author.toString(),
      embeds: [
        new Discord.EmbedBuilder()
          .setColor(client.config.colors.normal)
          .setTitle("STRANGLE  /  AUTOMOD")
          .setDescription(label)
          .setFooter({ text: "This channel may be exempted in the AutoMod configuration." }),
      ],
      allowedMentions: { users: [message.author.id], parse: [] },
    }).catch(() => null);

    if (warning) {
      const timer = setTimeout(() => warning.delete().catch(() => null), 5_000);
      timer.unref?.();
    }
  } catch (error) {
    console.error("[STRANGLE AUTOMOD] Link filter failed:", error);
  }
}

module.exports = (client) => {
  client.on(Discord.Events.MessageCreate, (message) => {
    void checkMessage(client, message);
  });

  client.on(Discord.Events.MessageUpdate, async (oldMessage, newMessage) => {
    try {
      if (!newMessage || oldMessage?.content === newMessage.content) return;
      if (newMessage.partial) newMessage = await newMessage.fetch().catch(() => newMessage);
      if (newMessage.partial || !newMessage.content) return;
      await checkMessage(client, newMessage);
    } catch (error) {
      console.error("[STRANGLE AUTOMOD] Edited-message filter failed:", error);
    }
  });
};

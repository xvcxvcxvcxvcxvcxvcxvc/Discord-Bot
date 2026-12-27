const Discord = require("discord.js");
const logChannels = require("../../database/models/logChannels");

const REQUIRED_PERMISSIONS = [
  Discord.PermissionFlagsBits.ViewChannel,
  Discord.PermissionFlagsBits.SendMessages,
  Discord.PermissionFlagsBits.EmbedLinks,
];

module.exports = (client) => {
  client.getLogs = async (guildOrId, category = null) => {
    try {
      const guild = typeof guildOrId === "string"
        ? client.guilds.cache.get(guildOrId) || await client.guilds.fetch(guildOrId).catch(() => null)
        : guildOrId;
      if (!guild?.id) return null;

      // Read the latest routing immediately after a setup command changes destinations.
      const config = await logChannels.findOne({ Guild: guild.id }).lean().exec();
      const fieldByCategory = { messages: "MessageChannel", voice: "VoiceChannel", members: "MemberChannel" };
      const hasCategoryRouting = Boolean(config?.MessageChannel || config?.VoiceChannel || config?.MemberChannel);
      const configuredChannel = category
        ? (config?.[fieldByCategory[category]] || (!hasCategoryRouting ? config?.Channel : null))
        : config?.Channel;
      if (!configuredChannel) return null;

      const channel = guild.channels.cache.get(configuredChannel)
        || await guild.channels.fetch(configuredChannel).catch(() => null);
      if (!channel || channel.type !== Discord.ChannelType.GuildText || !channel.send) return null;

      const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
      if (!botMember) return null;

      const permissions = channel.permissionsFor(botMember);
      if (!permissions?.has(REQUIRED_PERMISSIONS)) return null;

      return channel;
    } catch (error) {
      console.warn("[STRANGLE LOGGING] Could not resolve the configured log channel:", error?.message || error);
      return null;
    }
  };

  client.logCommand = async ({ command, user, guild, channel, source } = {}) => {
    if (!guild?.id || !user?.id || !command) return false;

    try {
      const destination = await client.getLogs(guild);
      if (!destination) return false;

      const commandName = String(command).replace(/\s+/g, " ").trim().slice(0, 250);
      const userName = String(user.tag || user.username || "Unknown user").slice(0, 200);
      const sourceName = String(source || "Command").slice(0, 100);
      const channelName = channel
        ? (channel.name ? "#" + channel.name : "Channel " + channel.id)
        : "Unknown channel";

      const embed = new Discord.EmbedBuilder()
        .setColor(client.config.colors.normal)
        .setTitle("STRANGLE  /  COMMAND USED")
        .addFields(
          { name: "Command", value: commandName || "Unknown command", inline: true },
          { name: "User", value: userName + " (" + user.id + ")", inline: true },
          { name: "Source", value: sourceName, inline: true },
          { name: "Channel", value: String(channelName).slice(0, 200), inline: false },
        )
        .setFooter({ text: "Command arguments are not stored in this log." })
        .setTimestamp();

      await destination.send({
        embeds: [embed],
        allowedMentions: { parse: [] },
      });
      return true;
    } catch (error) {
      console.warn("[STRANGLE LOGGING] Command log delivery failed:", error?.message || error);
      return false;
    }
  };
};

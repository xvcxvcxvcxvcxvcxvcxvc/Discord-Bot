const Discord = require("discord.js");
const logs = require("../../database/models/logChannels");
const boostLogs = require("../../database/models/boostChannels");
const levelLogs = require("../../database/models/levelChannels");

module.exports = async (client, interaction) => {
  const choice = interaction.options.getString("setup");
  const setups = {
    serverLogs: { schema: logs, name: "server-logs" }, levelLogs: { schema: levelLogs, name: "level-logs" }, boostLogs: { schema: boostLogs, name: "boost-logs" },
    messages: { schema: logs, name: "message-logs", field: "MessageChannel" }, voice: { schema: logs, name: "voice-logs", field: "VoiceChannel" },
    members: { schema: logs, name: "member-logs", field: "MemberChannel" }, all: { schema: logs, name: "server-logs", all: true },
  };
  const setup = setups[choice];
  if (!setup) return client.errNormal({ error: "That logging setup is not supported.", type: "editreply" }, interaction);
  try {
    const existing = await setup.schema.findOne({ Guild: interaction.guild.id }).lean();
    const existingId = setup.field ? existing?.[setup.field] : existing?.Channel;
    let channel = existingId ? await interaction.guild.channels.fetch(existingId).catch(() => null) : null;
    if (!channel?.isTextBased?.() || !channel.send) {
      const everyone = interaction.guild.roles.everyone;
      const botMember = interaction.guild.members.me || await interaction.guild.members.fetchMe();
      const permissions = [Discord.PermissionFlagsBits.ViewChannel, Discord.PermissionFlagsBits.SendMessages, Discord.PermissionFlagsBits.EmbedLinks, Discord.PermissionFlagsBits.ReadMessageHistory];
      channel = await interaction.guild.channels.create({
        name: setup.name, type: Discord.ChannelType.GuildText, reason: `Private ${setup.name} channel created by Strangle setup`,
        permissionOverwrites: [{ id: everyone.id, deny: [Discord.PermissionFlagsBits.ViewChannel] }, { id: interaction.user.id, allow: permissions }, { id: botMember.id, allow: permissions }],
      });
    }
    if (setup.schema === logs) {
      const update = { Guild: interaction.guild.id, Channel: setup.all ? channel.id : (existing?.Channel || channel.id) };
      if (setup.all) Object.assign(update, { MessageChannel: channel.id, VoiceChannel: channel.id, MemberChannel: channel.id });
      else if (setup.field) update[setup.field] = channel.id;
      else Object.assign(update, { MessageChannel: existing?.MessageChannel || channel.id, VoiceChannel: existing?.VoiceChannel || channel.id, MemberChannel: existing?.MemberChannel || channel.id });
      await logs.findOneAndUpdate({ Guild: interaction.guild.id }, { $set: update }, { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true });
      return client.succNormal({ text: setup.all ? `All logs are now being sent to ${channel}.` : `Logging has been configured in ${channel}.`, type: "editreply" }, interaction);
    }
    return client.createChannelSetup(setup.schema, channel, interaction);
  } catch (error) {
    console.error("[STRANGLE SETUP] Auto log channel creation failed:", error);
    return client.errNormal({ error: "I couldn't create or configure the logging channel. Check Manage Channels and channel-overwrite permissions.", type: "editreply" }, interaction);
  }
};

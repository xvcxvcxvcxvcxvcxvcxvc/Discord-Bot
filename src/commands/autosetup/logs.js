const Discord = require("discord.js");
const logs = require("../../database/models/logChannels");
const boostLogs = require("../../database/models/boostChannels");
const levelLogs = require("../../database/models/levelChannels");

module.exports = async (client, interaction) => {
  const choice = interaction.options.getString("setup");
  const setups = {
    serverLogs: { schema: logs, name: "server-logs" },
    levelLogs: { schema: levelLogs, name: "level-logs" },
    boostLogs: { schema: boostLogs, name: "boost-logs" },
  };
  const setup = setups[choice];
  if (!setup) {
    return client.errNormal({ error: "That logging setup is not supported.", type: "editreply" }, interaction);
  }

  try {
    const existing = await setup.schema.findOne({ Guild: interaction.guild.id }).lean();
    if (existing?.Channel) {
      const existingChannel = await interaction.guild.channels.fetch(existing.Channel).catch(() => null);
      if (existingChannel?.isTextBased?.() && existingChannel.send) {
        await client.createChannelSetup(setup.schema, existingChannel, interaction);
        return;
      }
    }

    const everyone = interaction.guild.roles.everyone;
    const botMember = interaction.guild.members.me || await interaction.guild.members.fetchMe();
    const permissions = [
      Discord.PermissionFlagsBits.ViewChannel,
      Discord.PermissionFlagsBits.SendMessages,
      Discord.PermissionFlagsBits.EmbedLinks,
      Discord.PermissionFlagsBits.ReadMessageHistory,
    ];
    const channel = await interaction.guild.channels.create({
      name: setup.name,
      type: Discord.ChannelType.GuildText,
      reason: `Private ${setup.name} channel created by Strangle setup`,
      permissionOverwrites: [
        { id: everyone.id, deny: [Discord.PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: permissions },
        { id: botMember.id, allow: permissions },
      ],
    });

    await client.createChannelSetup(setup.schema, channel, interaction);
  } catch (error) {
    console.error("[STRANGLE SETUP] Auto log channel creation failed:", error);
    return client.errNormal({
      error: "I couldn't create the logging channel. Check that Strangle has Manage Channels and permission to edit channel overwrites.",
      type: "editreply",
    }, interaction);
  }
};

const { PermissionFlagsBits } = require("discord.js");
const channelSchema = require("../../database/models/voiceChannels");

module.exports = async (client, interaction) => {
  const channel = interaction.member.voice.channel;
  if (!channel) return client.errNormal({ error: "Join your temporary voice channel first.", type: "editreply" }, interaction);

  const record = await channelSchema.findOne({ Guild: interaction.guild.id, Channel: channel.id });
  if (!record || record.Owner !== interaction.user.id) {
    return client.errNormal({ error: "Only the room owner can transfer ownership.", type: "editreply" }, interaction);
  }

  const target = interaction.options.getMember("user");
  if (!target || target.user.bot || target.id === interaction.user.id || target.voice.channelId !== channel.id) {
    return client.errNormal({ error: "Choose another non-bot member currently in your room.", type: "editreply" }, interaction);
  }

  try {
    await channel.permissionOverwrites.edit(target.id, {
      ViewChannel: true,
      Connect: true,
      ManageChannels: true,
      MoveMembers: true,
    });
    record.Owner = target.id;
    await record.save();
    await channel.permissionOverwrites.edit(interaction.user.id, {
      ManageChannels: null,
      MoveMembers: null,
    }).catch(() => {});
    return client.succNormal({ text: `Room ownership transferred to **${target.user.username}**.`, type: "editreply" }, interaction);
  } catch (error) {
    await channel.permissionOverwrites.edit(interaction.user.id, {
      Connect: true,
      ManageChannels: true,
      MoveMembers: true,
    }).catch(() => {});
    throw error;
  }
};

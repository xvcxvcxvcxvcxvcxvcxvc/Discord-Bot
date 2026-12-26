const { PermissionFlagsBits } = require("discord.js");
const channelSchema = require("../../database/models/voiceChannels");

module.exports = async (client, interaction) => {
  const channel = interaction.member.voice.channel;
  if (!channel) return client.errNormal({ error: "Join a temporary voice channel first.", type: "editreply" }, interaction);
  const record = await channelSchema.findOne({ Guild: interaction.guild.id, Channel: channel.id });
  if (!record) return client.errNormal({ error: "This is not a Strangle temporary room.", type: "editreply" }, interaction);

  if (record.Owner) {
    const owner = await interaction.guild.members.fetch(record.Owner).catch(() => null);
    if (owner?.voice.channelId === channel.id) {
      return client.errNormal({ error: "This room already has an active owner.", type: "editreply" }, interaction);
    }
  }

  try {
    await channel.permissionOverwrites.edit(interaction.user.id, {
      ViewChannel: true,
      Connect: true,
      ManageChannels: true,
      MoveMembers: true,
    });
    record.Owner = interaction.user.id;
    await record.save();
    return client.succNormal({ text: "You are now the owner of this room.", type: "editreply" }, interaction);
  } catch (error) {
    throw error;
  }
};

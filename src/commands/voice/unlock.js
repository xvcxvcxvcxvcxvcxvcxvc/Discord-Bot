const channelSchema = require("../../database/models/voiceChannels");
module.exports = async (client, interaction) => {
  const channel = interaction.member.voice.channel;
  if (!channel) return client.errNormal({ error: "Join your temporary voice channel first.", type: "editreply" }, interaction);
  const record = await channelSchema.findOne({ Guild: interaction.guild.id, Channel: channel.id });
  if (!record || record.Owner !== interaction.user.id) return client.errNormal({ error: "Only the room owner can manage this channel.", type: "editreply" }, interaction);
  await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { Connect: null });
  return client.succNormal({ text: "Your temporary room is now unlocked.", type: "editreply" }, interaction);
};

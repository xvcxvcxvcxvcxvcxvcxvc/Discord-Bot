const channelSchema = require("../../database/models/voiceChannels");
module.exports = async (client, interaction) => {
  const channel = interaction.member.voice.channel;
  if (!channel) return client.errNormal({ error: "Join your temporary voice channel first.", type: "editreply" }, interaction);
  const record = await channelSchema.findOne({ Guild: interaction.guild.id, Channel: channel.id });
  if (!record || record.Owner !== interaction.user.id) return client.errNormal({ error: "Only the room owner can manage access.", type: "editreply" }, interaction);
  const target = interaction.options.getMember("user");
  if (!target || target.id === interaction.user.id) return client.errNormal({ error: "Choose another server member.", type: "editreply" }, interaction);
  await channel.permissionOverwrites.delete(target.id).catch(() => {});
  return client.succNormal({ text: `Removed custom room access for **${target.user.username}**.`, type: "editreply" }, interaction);
};
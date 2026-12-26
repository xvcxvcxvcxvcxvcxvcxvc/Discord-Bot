const channelSchema = require("../../database/models/voiceChannels");
module.exports = async (client, interaction) => {
  const channel = interaction.member.voice.channel;
  if (!channel) return client.errNormal({ error: "Join your temporary voice channel first.", type: "editreply" }, interaction);
  const record = await channelSchema.findOne({ Guild: interaction.guild.id, Channel: channel.id });
  if (!record || record.Owner !== interaction.user.id) return client.errNormal({ error: "Only the room owner can manage this channel.", type: "editreply" }, interaction);
  const target = interaction.options.getMember("user");
  if (!target || target.id === interaction.user.id || target.voice.channelId !== channel.id) return client.errNormal({ error: "Choose another member currently in your room.", type: "editreply" }, interaction);
  await target.voice.disconnect("Removed by temporary room owner");
  return client.succNormal({ text: `Removed **${target.user.username}** from your room.`, type: "editreply" }, interaction);
};
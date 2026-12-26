const channelSchema = require("../../database/models/voiceChannels");
module.exports = async (client, interaction) => {
  const channel = interaction.member.voice.channel;
  if (!channel) return client.errNormal({ error: "Join your temporary voice channel first.", type: "editreply" }, interaction);
  const record = await channelSchema.findOne({ Guild: interaction.guild.id, Channel: channel.id });
  if (!record || record.Owner !== interaction.user.id) return client.errNormal({ error: "Only the room owner can manage this channel.", type: "editreply" }, interaction);
  const limit = interaction.options.getInteger("limit");
  await channel.setUserLimit(limit);
  return client.succNormal({ text: limit ? `Room limit set to **${limit}**.` : "Room limit removed.", type: "editreply" }, interaction);
};

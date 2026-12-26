const channelSchema = require("../../database/models/voiceChannels");
module.exports = async (client, interaction) => {
  const channel = interaction.member.voice.channel;
  if (!channel) return client.errNormal({ error: "Join a temporary voice channel first.", type: "editreply" }, interaction);
  const record = await channelSchema.findOne({ Guild: interaction.guild.id, Channel: channel.id });
  if (!record) return client.errNormal({ error: "This is not a Strangle temporary room.", type: "editreply" }, interaction);
  if (record.Owner && interaction.guild.members.cache.has(record.Owner)) return client.errNormal({ error: "This room already has an active owner.", type: "editreply" }, interaction);
  record.Owner = interaction.user.id;
  await record.save();
  return client.succNormal({ text: "You are now the owner of this room.", type: "editreply" }, interaction);
};

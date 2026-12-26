const channelSchema = require("../../database/models/voiceChannels");
module.exports = async (client, interaction) => {
  const channel = interaction.member.voice.channel;
  if (!channel) return client.errNormal({ error: "Join your temporary voice channel first.", type: "editreply" }, interaction);
  const record = await channelSchema.findOne({ Guild: interaction.guild.id, Channel: channel.id });
  if (!record || record.Owner !== interaction.user.id) return client.errNormal({ error: "Only the room owner can manage this channel.", type: "editreply" }, interaction);
  const name = interaction.options.getString("name", true).trim();
  if (!name) return client.errNormal({ error: "Enter a valid channel name.", type: "editreply" }, interaction);
  await channel.setName(name.slice(0, 100));
  return client.succNormal({ text: `Room renamed to **${name.slice(0, 100)}**.`, type: "editreply" }, interaction);
};

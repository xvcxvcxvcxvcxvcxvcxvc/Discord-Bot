const { SlashCommandBuilder, EmbedBuilder, ChannelType } = require("discord.js");
const snipes = require("../../utils/snipeStore");
module.exports = {
  data: new SlashCommandBuilder().setName("reactionsnipe").setDescription("Show the latest removed reaction in this channel.")
    .addChannelOption(o => o.setName("channel").setDescription("Channel to check").addChannelTypes(ChannelType.GuildText).setRequired(false)),
  run: async (client, interaction) => {
    const channel = interaction.options.getChannel("channel") || interaction.channel;
    const entry = snipes.get("reaction", interaction.guildId, channel.id);
    if (!entry) return interaction.reply({ content: "There isn't a recently removed reaction saved for that channel.", ephemeral: true });
    const embed = new EmbedBuilder().setColor(client.config.colors.normal).setTitle("Removed reaction")
      .setDescription(`${entry.emoji} was removed from [this message](${entry.url}).`)
      .addFields({ name: "Reactor", value: entry.reactorTag, inline: true }, { name: "Message author", value: entry.authorTag, inline: true }, { name: "Channel", value: `<#${channel.id}>`, inline: true })
      .setTimestamp(entry.timestamp);
    return interaction.reply({ embeds: [embed], ephemeral: true, allowedMentions: { parse: [] } });
  },
};

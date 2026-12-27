const { SlashCommandBuilder, EmbedBuilder, ChannelType } = require("discord.js");
const snipes = require("../../utils/snipeStore");
module.exports = {
  data: new SlashCommandBuilder().setName("editsnipe").setDescription("Show the latest edited message in this channel.")
    .addChannelOption(o => o.setName("channel").setDescription("Channel to check").addChannelTypes(ChannelType.GuildText).setRequired(false)),
  run: async (client, interaction) => {
    const channel = interaction.options.getChannel("channel") || interaction.channel;
    const entry = snipes.get("edited", interaction.guildId, channel.id);
    if (!entry) return interaction.reply({ content: "There isn't a recently edited message saved for that channel.", ephemeral: true });
    const embed = new EmbedBuilder().setColor(client.config.colors.normal).setTitle("Edited message")
      .setDescription(`**Before**\n${entry.content || "*No text content*"}\n\n**After**\n${entry.after || "*No text content*"}`.slice(0,4000))
      .addFields({ name: "Author", value: entry.authorTag, inline: true }, { name: "Channel", value: `<#${channel.id}>`, inline: true }, { name: "Edited", value: `<t:${Math.floor(entry.timestamp/1000)}:R>`, inline: true })
      .setURL(entry.url);
    return interaction.reply({ embeds: [embed], ephemeral: true, allowedMentions: { parse: [] } });
  },
};

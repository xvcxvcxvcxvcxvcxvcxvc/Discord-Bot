const { SlashCommandBuilder, EmbedBuilder, ChannelType } = require("discord.js");
const snipes = require("../../utils/snipeStore");
module.exports = {
  data: new SlashCommandBuilder().setName("snipe").setDescription("Show the latest deleted message in this channel.")
    .addChannelOption(o => o.setName("channel").setDescription("Channel to check").addChannelTypes(ChannelType.GuildText).setRequired(false)),
  run: async (client, interaction) => {
    const channel = interaction.options.getChannel("channel") || interaction.channel;
    const entry = snipes.get("deleted", interaction.guildId, channel.id);
    if (!entry) return interaction.reply({ content: "There isn't a recently deleted message saved for that channel.", ephemeral: true });
    const author = entry.authorId ? await client.users.fetch(entry.authorId).catch(() => null) : null;
    const embed = new EmbedBuilder().setColor(client.config.colors.normal).setTitle("Deleted message")
      .setAuthor({ name: entry.authorTag, ...(author ? { iconURL: author.displayAvatarURL() } : {}) })
      .setDescription(entry.content || "*No text content*")
      .addFields({ name: "Channel", value: `<#${channel.id}>`, inline: true }, { name: "Deleted", value: `<t:${Math.floor(entry.timestamp / 1000)}:R>`, inline: true })
      .setFooter({ text: `Message ID: ${entry.messageId}` });
    if (entry.attachments.length) embed.addFields({ name: "Attachments", value: entry.attachments.map((url,i) => `[File ${i+1}](${url})`).join("\n").slice(0,1024) });
    return interaction.reply({ embeds: [embed], ephemeral: true, allowedMentions: { parse: [] } });
  },
};

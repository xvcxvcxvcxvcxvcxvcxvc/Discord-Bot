const { CommandInteraction, Client, SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Open the Strangle command center and feature guide."),

  /**
   * @param {Client} client
   * @param {CommandInteraction} interaction
   */
  run: async (client, interaction) => {
    await interaction.deferReply({ withResponse: true });

    const row = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("Bot-helppanel")
        .setPlaceholder("Choose a section")
        .addOptions(
          { label: "Command directory", description: "Browse every command category", emoji: "⌘", value: "commands-Bothelp" },
          { label: "Invite Strangle", description: "Add the bot to your server", emoji: "↗", value: "invite-Bothelp" },
          { label: "What's new", description: "Read the latest updates", emoji: "✳", value: "changelogs-Bothelp" },
        ),
    );

    const embed = new EmbedBuilder()
      .setColor(client.config.colors.normal)
      .setAuthor({ name: "STRANGLE  /  COMMAND CENTER", iconURL: client.user.displayAvatarURL({ size: 256 }) })
      .setDescription("**Your server. Under control.**\n\nEverything your community needs in one place — moderation, security, automation, music and more. Pick a section below to get started.")
      .addFields(
        { name: "01  /  GET STARTED", value: "Use slash commands like `/help` or your server's configured prefix (default: `!`).", inline: false },
        { name: "02  /  NEED A HAND?", value: "Run `/report bug` to send feedback or report an issue.", inline: false },
        { name: "03  /  ADD STRANGLE", value: `[Invite Strangle to your server](${client.config.discord.botInvite})`, inline: false },
      )
      .setThumbnail(client.user.displayAvatarURL({ size: 512 }))
      .setFooter({ text: "STRANGLE  /  SERVER MANAGEMENT", iconURL: client.user.displayAvatarURL({ size: 128 }) })
      .setTimestamp();

    return client.sendEmbed({ embeds: [embed], components: [row], type: "editreply" }, interaction);
  },
};

const { CommandInteraction, Client } = require("discord.js");
const { SlashCommandBuilder } = require("discord.js");
const Discord = require("discord.js");
const moment = require("moment");
require("moment-duration-format");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Get help with the bot"),

  /**
   * @param {Client} client
   * @param {CommandInteraction} interaction
   * @param {String[]} args
   */

  run: async (client, interaction, args) => {
    await interaction.deferReply({ withResponse: true });
    const row = new Discord.ActionRowBuilder().addComponents(
      new Discord.StringSelectMenuBuilder()
        .setCustomId("Bot-helppanel")
        .setPlaceholder("Choose an option")
        .addOptions([
          {
            label: `Commands`,
            description: `Show the commands of Strangle!`,
            emoji: "💻",
            value: "commands-Bothelp",
          },
          {
            label: `Invite`,
            description: `Invite Strangle to your server`,
            emoji: "📨",
            value: "invite-Bothelp",
          },
          {
            label: `Changelogs`,
            description: `Show the bot changelogs`,
            emoji: "📃",
            value: "changelogs-Bothelp",
          },
        ]),
    );

    return client.embed(
      {
        title: `Strangle Help`,
        desc: `Moderation, music, economy, games and more. Pick an option in the menu below.`,
        thumbnail: client.user.avatarURL({ size: 256 }),
        fields: [
          {
            name: `⌨️ Two ways to use me`,
            value: `Slash commands like \`/help\`, or messages like \`.help\``,
          },
          {
            name: `🪲 Found a bug?`,
            value: `Report it with \`/report bug\``,
          },
          {
            name: `🔗 Links`,
            value: `[Invite Strangle](${client.config.discord.botInvite})`,
          },
        ],
        components: [row],
        type: "editreply",
      },
      interaction,
    );
  },
};

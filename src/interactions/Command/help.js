const { CommandInteraction, Client } = require("discord.js");
const { SlashCommandBuilder } = require("discord.js");
const Discord = require("discord.js");
const moment = require("moment");
require("moment-duration-format");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Explore the Strangle command center and feature guide."),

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
        .setPlaceholder("Explore Strangle")
        .addOptions([
          {
            label: `Commands`,
            description: `Browse every Strangle command category`,
            emoji: "💻",
            value: "commands-Bothelp",
          },
          {
            label: `Invite`,
            description: `Add Strangle to your Discord server`,
            emoji: "📨",
            value: "invite-Bothelp",
          },
          {
            label: `Changelogs`,
            description: `See what is new with Strangle`,
            emoji: "📃",
            value: "changelogs-Bothelp",
          },
        ]),
    );

    return client.embed(
      {
        title: `STRANGLE  •  COMMAND CENTER`,
        desc: `YOUR SERVER. UNDER CONTROL.\n\nOne toolkit for moderation, automation, community, music and more. Choose a section below to explore what Strangle can do.`,
        thumbnail: client.user.avatarURL({ size: 256 }),
        fields: [
          {
            name: `⌘  GETTING STARTED`,
            value: `Slash commands like \`/help\`, or messages like \`.help\``,
          },
          {
            name: `◈  HELP IMPROVE STRANGLE`,
            value: `Report it with \`/report bug\``,
          },
          {
            name: `↗  QUICK ACCESS`,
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

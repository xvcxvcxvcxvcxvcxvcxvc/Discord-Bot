const { CommandInteraction, Client } = require("discord.js");
const { SlashCommandBuilder } = require("discord.js");
const Discord = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("thanks")
    .setDescription("Recognize helpful members and community contributions.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("help")
        .setDescription("Open the Strangle guide for this category"),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("check")
        .setDescription("See your thanks")
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("Select a user")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("thanks")
        .setDescription("Thanks a user")
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("Select a user")
            .setRequired(true),
        ),
    ),
  /**
   * @param {Client} client
   * @param {CommandInteraction} interaction
   * @param {String[]} args
   */

  run: async (client, interaction, args) => {
    await interaction.deferReply({ withResponse: true });
    client.loadSubcommands(client, interaction, args);
  },
};

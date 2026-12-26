const { CommandInteraction, Client } = require("discord.js");
const { SlashCommandBuilder } = require("discord.js");
const Discord = require("discord.js");

const model = require("../../database/models/badge");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("developers")
    .setDescription("Developer tools and diagnostics for Strangle.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("help")
        .setDescription(
          "Get information about the developers category commands",
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("eval")
        .setDescription("Get the result of a piece of code")
        .addStringOption((option) =>
          option.setName("code").setDescription("Your code").setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("badge")
        .setDescription("Manage the bot badges")
        .addBooleanOption((option) =>
          option
            .setName("new")
            .setDescription("Select a boolean")
            .setRequired(true),
        )
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("Select a user")
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName("badge")
            .setDescription("Choose your badge")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("ban")
        .setDescription("Manage the bot bans")
        .addBooleanOption((option) =>
          option
            .setName("new")
            .setDescription("Select a boolean")
            .setRequired(true),
        )
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("Select a user")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("credits")
        .setDescription("Manage the bot credits")
        .addStringOption((option) =>
          option
            .setName("type")
            .setDescription("The type of credits")
            .setRequired(true)
            .addChoices(
              { name: "Add", value: "add" },
              { name: "Remove", value: "remove" },
            ),
        )
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("Select a user")
            .setRequired(true),
        )
        .addNumberOption((option) =>
          option
            .setName("amount")
            .setDescription("Amount of credits")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("servers")
        .setDescription("See all servers from this shard"),
    ),
  /**
   * @param {Client} client
   * @param {CommandInteraction} interaction
   * @param {String[]} args
   */

  run: async (client, interaction, args) => {
    model.findOne({ User: interaction.user.id }).then(async (data) => {
      if (data && data.FLAGS.includes("DEVELOPER")) {
        await interaction.deferReply({ withResponse: true });
        client.loadSubcommands(client, interaction, args);
      } else {
        return client.errNormal(
          {
            error: "Only Strangle developers are allowed to do this",
            type: "ephemeral",
          },
          interaction,
        );
      }
    });
  },
};

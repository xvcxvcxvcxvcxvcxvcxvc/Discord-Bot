const { CommandInteraction, Client } = require("discord.js");
const { SlashCommandBuilder } = require("discord.js");
const Discord = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("autosetup")
    .setDescription("Set up essential Strangle modules in a few steps.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("help")
        .setDescription("Get information about the auto setup commands"),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("logs")
        .setDescription("Set the logs from the server")
        .addStringOption((option) =>
          option
            .setName("setup")
            .setDescription("The setup that you want")
            .setRequired(true)
            .addChoices(
              { name: "All logs (messages, voice, members)", value: "all" },
              { name: "Message logs", value: "messages" },
              { name: "Voice logs", value: "voice" },
              { name: "Member logs", value: "members" },
              { name: "Server logs (legacy)", value: "serverLogs" },
              { name: "Level logs", value: "levelLogs" },
              { name: "Boost logs", value: "boostLogs" },
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("fun")
        .setDescription("Set the fun channels from the server")
        .addStringOption((option) =>
          option
            .setName("setup")
            .setDescription("The setup that you want")
            .setRequired(true)
            .addChoices(
              { name: "Birthdays", value: "birthdays" },
              { name: "Chatbot", value: "chatbot" },
              { name: "Reviews", value: "reviews" },
              { name: "Suggestions", value: "suggestions" },
              { name: "Starboard", value: "starboard" },
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("games")
        .setDescription("Set the game channels from the server")
        .addStringOption((option) =>
          option
            .setName("setup")
            .setDescription("The setup that you want")
            .setRequired(true)
            .addChoices(
              { name: "Counting", value: "counting" },
              { name: "Guess the number", value: "gtn" },
              { name: "Guess the word", value: "gtw" },
              { name: "Word snake", value: "wordsnake" },
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("welcome")
        .setDescription("Setup the welcome system")
        .addStringOption((option) =>
          option
            .setName("setup")
            .setDescription("The setup that you want")
            .setRequired(true)
            .addChoices(
              { name: "Welcome channel", value: "welcomechannel" },
              { name: "Welcome role", value: "welcomerole" },
              { name: "Leave channnel", value: "leavechannel" },
            ),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("customvoice")
        .setDescription("Set the custom voice channels from the server"),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("ticketpanel")
        .setDescription("Set the ticket panel from the server"),
    ),
  /**
   * @param {Client} client
   * @param {CommandInteraction} interaction
   * @param {String[]} args
   */

  run: async (client, interaction, args) => {
    await interaction.deferReply({ withResponse: true });
    const perms = await client.checkUserPerms(
      {
        flags: [Discord.PermissionsBitField.Flags.Administrator],
        perms: [Discord.PermissionsBitField.Flags.Administrator],
      },
      interaction,
    );

    if (perms == false) return;

    client.loadSubcommands(client, interaction, args);
  },
};

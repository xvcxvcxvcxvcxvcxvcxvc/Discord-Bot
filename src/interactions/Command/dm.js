const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("dm")
    .setDescription("Send a member a DM or review messages sent to Strangle.")
        .addSubcommand((sub) =>
      sub
        .setName("send")
        .setDescription("Send a direct message to a server member")
        .addUserOption((option) =>
          option.setName("user").setDescription("Member to message").setRequired(true),
        )
        .addStringOption((option) =>
          option.setName("message").setDescription("Message to send").setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("all")
        .setDescription("Send one announcement DM to members who opted in")
        .addStringOption((option) =>
          option.setName("message").setDescription("Announcement to send").setRequired(true),
        )
        .addBooleanOption((option) =>
          option.setName("confirm").setDescription("Confirm sending to all opted-in members").setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("optin")
        .setDescription("Choose whether you receive server announcement DMs")
        .addBooleanOption((option) =>
          option.setName("enabled").setDescription("Enable or disable announcement DMs").setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("history")
        .setDescription("View messages the selected user sent directly to Strangle")
        .addUserOption((option) =>
          option.setName("user").setDescription("Member whose messages you want to review").setRequired(true),
        )
        .addIntegerOption((option) =>
          option.setName("limit").setDescription("Number of recent messages (1–15)").setMinValue(1).setMaxValue(15),
        ),
    ),

  run: async (client, interaction, args) => {
    await interaction.deferReply({ withResponse: true });
    return client.loadSubcommands(client, interaction, args);
  },
};

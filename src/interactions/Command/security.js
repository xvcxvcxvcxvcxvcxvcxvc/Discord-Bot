const { SlashCommandBuilder, PermissionsBitField, ChannelType } = require("discord.js");
const SecurityConfig = require("../../database/models/securityConfig");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("security")
    .setDescription("Configure Strangle's server security protections.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("antinuke")
        .setDescription("Configure alerts for mass channel and role deletions.")
        .addBooleanOption((option) =>
          option.setName("enabled").setDescription("Turn Anti-Nuke monitoring on or off.").setRequired(true),
        )
        .addIntegerOption((option) =>
          option.setName("threshold").setDescription("Number of destructive actions before an alert (2–10).").setMinValue(2).setMaxValue(10).setRequired(false),
        )
        .addIntegerOption((option) =>
          option.setName("window").setDescription("Detection window in seconds (5–60).").setMinValue(5).setMaxValue(60).setRequired(false),
        )
        .addChannelOption((option) =>
          option.setName("log_channel").setDescription("Optional channel for security alerts.").addChannelTypes(ChannelType.GuildText).setRequired(false),
        ),
    ),

  run: async (client, interaction) => {
    const allowed = await client.checkUserPerms(
      {
        flags: [PermissionsBitField.Flags.Administrator],
        perms: [PermissionsBitField.Flags.Administrator],
      },
      interaction,
    );
    if (allowed === false) return;

    await interaction.deferReply({ ephemeral: true });
    const enabled = interaction.options.getBoolean("enabled", true);
    const threshold = interaction.options.getInteger("threshold");
    const window = interaction.options.getInteger("window");
    const logChannel = interaction.options.getChannel("log_channel");

    const update = { AntiNuke: enabled };
    if (threshold !== null) update.AntiNukeThreshold = threshold;
    if (window !== null) update.AntiNukeWindow = window;
    if (logChannel) update.SecurityLogChannel = logChannel.id;

    const config = await SecurityConfig.findOneAndUpdate(
      { Guild: interaction.guild.id },
      { $set: update, $setOnInsert: { Guild: interaction.guild.id } },
      { upsert: true, new: true, runValidators: true },
    );

    const channelText = config.SecurityLogChannel ? `<#${config.SecurityLogChannel}>` : "the existing server log channel";
    return interaction.editReply({
      content: [
        `**Anti-Nuke monitoring ${config.AntiNuke ? "enabled" : "disabled"}**`,
        `Threshold: **${config.AntiNukeThreshold}** destructive actions`,
        `Window: **${config.AntiNukeWindow} seconds**`,
        `Alerts: **${channelText}**`,
        "Current response: **alert only**. Strangle will not automatically punish admins or change server permissions.",
      ].join("\\n"),
    });
  },
};

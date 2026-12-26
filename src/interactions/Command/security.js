const Discord = require("discord.js");
const SecurityConfig = require("../../database/models/securityConfig");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = {
  data: new Discord.SlashCommandBuilder()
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
          option.setName("threshold").setDescription("Number of destructive actions before an alert (2–10).").setMinValue(2).setMaxValue(10),
        )
        .addIntegerOption((option) =>
          option.setName("window").setDescription("Detection window in seconds (5–60).").setMinValue(5).setMaxValue(60),
        )
        .addChannelOption((option) =>
          option.setName("log_channel").setDescription("Channel for security alerts.").addChannelTypes(Discord.ChannelType.GuildText),
        ),
    ),

  run: async (client, interaction) => {
    await interaction.deferReply({ flags: Discord.MessageFlags.Ephemeral });

    const allowed = await client.checkUserPerms({
      flags: [Discord.PermissionFlagsBits.Administrator],
    }, interaction);
    if (allowed === false) return;

    if (!interaction.guild || !interaction.guildId) {
      return client.errNormal({ error: "Anti-Nuke can only be configured inside a server.", type: "editreply" }, interaction);
    }

    const enabled = interaction.options.getBoolean("enabled", true);
    const threshold = interaction.options.getInteger("threshold");
    const window = interaction.options.getInteger("window");
    const selectedChannel = interaction.options.getChannel("log_channel");

    try {
      const existing = await SecurityConfig.findOne({ Guild: interaction.guildId }).lean();
      const botMember = interaction.guild.members.me || await interaction.guild.members.fetchMe();

      if (enabled && !botMember.permissions.has(Discord.PermissionFlagsBits.ViewAuditLog)) {
        return client.errNormal({
          error: "I need the View Audit Log permission before Anti-Nuke monitoring can be enabled.",
          type: "editreply",
        }, interaction);
      }

      let alertChannel = selectedChannel;
      if (!alertChannel && existing?.SecurityLogChannel) {
        alertChannel = await interaction.guild.channels.fetch(existing.SecurityLogChannel).catch(() => null);
      }
      if (!alertChannel && enabled) {
        alertChannel = await Promise.resolve(client.getLogs(interaction.guildId)).catch(() => null);
      }

      if (enabled) {
        const required = [
          Discord.PermissionFlagsBits.ViewChannel,
          Discord.PermissionFlagsBits.SendMessages,
          Discord.PermissionFlagsBits.EmbedLinks,
        ];
        if (!alertChannel?.isTextBased?.() || !alertChannel.permissionsFor(botMember)?.has(required)) {
          return client.errNormal({
            error: "Choose a text channel where Strangle can view the channel, send messages, and embed links.",
            type: "editreply",
          }, interaction);
        }
      }

      const update = { AntiNuke: enabled };
      if (threshold !== null) update.AntiNukeThreshold = threshold;
      if (window !== null) update.AntiNukeWindow = window;
      if (alertChannel) update.SecurityLogChannel = alertChannel.id;

      const config = await SecurityConfig.findOneAndUpdate(
        { Guild: interaction.guildId },
        { $set: update, $setOnInsert: { Guild: interaction.guildId } },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      );

      return interaction.editReply({
        content: [
          `**Anti-Nuke monitoring ${config.AntiNuke ? "enabled" : "disabled"}**`,
          `Threshold: **${config.AntiNukeThreshold}** destructive actions`,
          `Window: **${config.AntiNukeWindow} seconds**`,
          `Alerts: **${config.SecurityLogChannel ? `<#${config.SecurityLogChannel}>` : "not configured"}**`,
          "Response: **alert only**. Strangle will not automatically punish members or change server permissions.",
        ].join("\\n"),
      });
    } catch (error) {
      client.emit("errorCreate", error, "security antinuke", interaction);
    }
  },
};

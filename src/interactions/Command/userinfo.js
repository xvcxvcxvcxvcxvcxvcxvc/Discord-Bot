const {
  SlashCommandBuilder,
  ApplicationIntegrationType,
  InteractionContextType,
  MessageFlags,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("Show your profile information or another user's.")
    .setIntegrationTypes(ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall)
    .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel)
    .addUserOption((option) =>
      option.setName("user").setDescription("Whose profile to show (defaults to you)").setRequired(false),
    ),

  run: async (client, interaction) => {
    await interaction.deferReply({
      ...(interaction.inGuild() ? { flags: MessageFlags.Ephemeral } : {}),
    });
    return require("../../commands/guild/userinfo")(client, interaction);
  },
};

const {
  SlashCommandBuilder,
  ApplicationIntegrationType,
  InteractionContextType,
  MessageFlags,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Show your avatar or another user's avatar.")
    .setIntegrationTypes(ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall)
    .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel)
    .addUserOption((option) =>
      option.setName("user").setDescription("Whose avatar to show (defaults to you)").setRequired(false),
    ),

  run: async (client, interaction) => {
    await interaction.deferReply({
      ...(interaction.inGuild() ? { flags: MessageFlags.Ephemeral } : {}),
    });
    return require("../../commands/images/avatar")(client, interaction);
  },
};

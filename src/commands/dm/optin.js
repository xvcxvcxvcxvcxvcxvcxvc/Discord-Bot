const DmOptIns = require("../../database/models/dmOptIns");

module.exports = async (client, interaction) => {
  if (!interaction.guild) {
    return interaction.editReply({ content: "This command can only be used inside a server." });
  }

  const enabled = interaction.options.getBoolean("enabled", true);
  await DmOptIns.findOneAndUpdate(
    { Guild: interaction.guild.id, User: interaction.user.id },
    { $set: { Enabled: enabled, UpdatedAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  return interaction.editReply({
    content: enabled
      ? "You're opted in to announcement DMs from this server. You can opt out any time with `/dm optin enabled:false`."
      : "You've opted out of announcement DMs from this server. You can opt back in any time with `/dm optin enabled:true`.",
  });
};

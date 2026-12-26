const Discord = require("discord.js");
const Warnings = require("../../database/models/warnings");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const allowed = await client.checkUserPerms({
    flags: [Discord.PermissionFlagsBits.ManageMessages],
  }, interaction);
  if (allowed === false) return;

  const user = interaction.options.getUser("user", true);
  const caseNumber = interaction.options.getInteger("case", true);

  if (!Number.isInteger(caseNumber) || caseNumber < 1) {
    return client.errNormal({ error: "Enter a valid warning case number.", type: "editreply" }, interaction);
  }

  try {
    const record = await Warnings.findOne({
      Guild: interaction.guildId,
      User: user.id,
      "Warnings.Case": caseNumber,
    }).lean();

    const warning = record?.Warnings?.find((item) => Number(item.Case) === caseNumber);
    if (!warning) {
      return client.errNormal({
        error: "That user does not have warning case #" + caseNumber + ".",
        type: "editreply",
      }, interaction);
    }

    const result = await Warnings.updateOne(
      { Guild: interaction.guildId, User: user.id, "Warnings.Case": caseNumber },
      { $pull: { Warnings: { Case: caseNumber } } },
    );

    if (!result.modifiedCount) {
      return client.errNormal({
        error: "That warning was already removed. Refresh the warning list and try again.",
        type: "editreply",
      }, interaction);
    }

    let notified = false;
    try {
      await user.send({
        embeds: [
          client.templateEmbed()
            .setTitle("Server warning removed")
            .setDescription("Warning case #" + caseNumber + " was removed in **" + interaction.guild.name + "**.")
            .addFields({ name: "Original reason", value: String(warning.Reason || "Not recorded").slice(0, 1000) }),
        ],
        allowedMentions: { parse: [] },
      });
      notified = true;
    } catch {
      // DMs are best-effort and never roll back a completed database update.
    }

    client.emit("warnRemove", user, interaction.user);
    return client.succNormal({
      text: "Warning case #" + caseNumber + " was removed successfully.",
      fields: [
        { name: "User", value: user.tag || user.username, inline: true },
        { name: "Notification", value: notified ? "DM delivered" : "DM could not be delivered", inline: true },
      ],
      type: "editreply",
    }, interaction);
  } catch (error) {
    client.emit("errorCreate", error, "moderation unwarn", interaction);
  }
};

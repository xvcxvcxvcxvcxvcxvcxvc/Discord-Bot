const Discord = require("discord.js");
const Warnings = require("../../database/models/warnings");
const WarnCase = require("../../database/models/warnCase");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const allowed = await client.checkUserPerms({
    flags: [Discord.PermissionFlagsBits.ManageMessages],
  }, interaction);
  if (allowed === false) return;

  const user = interaction.options.getUser("user", true);
  const reason = (interaction.options.getString("reason", true) || "No reason provided").trim().slice(0, 500);

  if (user.bot) {
    return client.errNormal({
      error: "Warnings cannot be issued to bot accounts.",
      type: "editreply",
    }, interaction);
  }

  const member = await interaction.guild.members.fetch(user.id).catch(() => null);
  if (!member) {
    return client.errNormal({
      error: "That user is not a member of this server.",
      type: "editreply",
    }, interaction);
  }

  try {
    // Atomically increment the per-guild case counter so concurrent warnings
    // don't receive the same case number once the counter exists.
    const counter = await WarnCase.findOneAndUpdate(
      { Guild: interaction.guildId },
      { $inc: { Case: 1 }, $setOnInsert: { Guild: interaction.guildId } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    const caseNumber = counter.Case;
    await Warnings.findOneAndUpdate(
      { Guild: interaction.guildId, User: user.id },
      {
        $setOnInsert: { Guild: interaction.guildId, User: user.id },
        $push: {
          Warnings: {
            Moderator: interaction.user.id,
            Reason: reason,
            Date: Date.now(),
            Case: caseNumber,
          },
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    let notified = false;
    try {
      await user.send({
        embeds: [
          client.templateEmbed()
            .setTitle("Server warning")
            .setDescription("You received a warning in **" + interaction.guild.name + "**.")
            .addFields(
              { name: "Case", value: String(caseNumber), inline: true },
              { name: "Moderator", value: interaction.user.tag, inline: true },
              { name: "Reason", value: reason, inline: false },
            ),
        ],
        allowedMentions: { parse: [] },
      });
      notified = true;
    } catch {
      // A closed DM doesn't invalidate a warning stored successfully.
    }

    client.emit("warnAdd", user, interaction.user, reason);
    return client.succNormal({
      text: "Warning recorded successfully.",
      fields: [
        { name: "User", value: user.tag || user.username, inline: true },
        { name: "Case", value: String(caseNumber), inline: true },
        { name: "Notification", value: notified ? "DM delivered" : "DM could not be delivered", inline: true },
        { name: "Reason", value: reason, inline: false },
      ],
      type: "editreply",
    }, interaction);
  } catch (error) {
    client.emit("errorCreate", error, "moderation warn", interaction);
  }
};

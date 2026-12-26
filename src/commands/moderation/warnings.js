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

  try {
    const record = await Warnings.findOne({
      Guild: interaction.guildId,
      User: user.id,
    }).lean();

    const entries = Array.isArray(record?.Warnings) ? record.Warnings : [];
    if (!entries.length) {
      return client.embed({
        title: "Warnings",
        desc: user.tag + " has no active warnings in this server.",
        type: "editreply",
      }, interaction);
    }

    // Discord embeds have strict field and total-character limits. Show the
    // twenty most recent cases, with reasons bounded before building the embed.
    const recent = entries.slice(-20).reverse();
    const fields = [
      { name: "Total active warnings", value: String(entries.length), inline: true },
      { name: "Showing", value: String(recent.length) + " most recent", inline: true },
      ...recent.map((item) => ({
        name: "Case #" + String(item.Case || "unknown"),
        value: [
          "Reason: " + String(item.Reason || "Not recorded").slice(0, 650),
          "Moderator: <@" + String(item.Moderator || "") + ">",
          item.Date ? "Date: <t:" + Math.floor(new Date(item.Date).getTime() / 1000) + ":R>" : null,
        ].filter(Boolean).join("\\n").slice(0, 950),
        inline: false,
      })),
    ];

    return client.embed({
      title: "Warnings · " + (user.tag || user.username),
      desc: "Active moderation history for this member.",
      fields,
    }, interaction);
  } catch (error) {
    client.emit("errorCreate", error, "moderation warnings", interaction);
  }
};

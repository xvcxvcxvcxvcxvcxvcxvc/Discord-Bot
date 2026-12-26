const { EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const DmMessages = require("../../database/models/dmMessages");

module.exports = async (client, interaction) => {
  if (!interaction.member?.permissions?.has(PermissionFlagsBits.ManageGuild)) {
    return client.errMissingPerms(
      { perms: ["Manage Server"], type: "editreply" },
      interaction,
    );
  }

  const user = interaction.options.getUser("user", true);
  const limit = interaction.options.getInteger("limit") || 10;
  const records = await DmMessages.find({ User: user.id })
    .sort({ CreatedAt: -1 })
    .limit(Math.min(Math.max(limit, 1), 15))
    .lean()
    .exec();

  const embed = new EmbedBuilder()
    .setColor(client.config.colors.normal)
    .setAuthor({
      name: "STRANGLE  /  DM INBOX",
      iconURL: client.user.displayAvatarURL({ size: 128 }),
    })
    .setTitle(`Messages from ${user.username}`)
    .setDescription(
      records.length
        ? "These are messages this user sent directly to Strangle. This does not include their private conversations with other users."
        : "No messages from this user have been stored in the Strangle inbox.",
    )
    .setFooter({ text: `STRANGLE  /  ${records.length} MESSAGES` })
    .setTimestamp();

  for (const record of records.reverse()) {
    const content = String(record.Content || "[No text content]").slice(0, 850);
    const attachments = (record.Attachments || []).slice(0, 3);
    const attachmentText = attachments.length
      ? "\\n\\nAttachments: " + attachments.map((url, index) => `[File ${index + 1}](${url})`).join(" · ")
      : "";
    const date = record.CreatedAt ? new Date(record.CreatedAt) : new Date();
    embed.addFields({
      name: `${date.toLocaleString()}  •  ${record.Username || user.username}`.slice(0, 256),
      value: (content + attachmentText).slice(0, 1024),
    });
  }

  return interaction.editReply({ embeds: [embed] });
};

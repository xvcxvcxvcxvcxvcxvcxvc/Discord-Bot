const Discord = require("discord.js");
const { getModerationHierarchyError } = require("../../utils/moderationChecks");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const permission = await client.checkPerms({
    flags: [Discord.PermissionFlagsBits.BanMembers],
  }, interaction);
  if (permission === false) return;

  const target = interaction.options.getUser("user", true);
  const reason = (interaction.options.getString("reason") || "Not given").trim().slice(0, 500);

  if (target.id === interaction.user.id || target.id === client.user.id) {
    return client.errNormal({ error: "You cannot ban yourself or Strangle.", type: "editreply" }, interaction);
  }

  const existingBan = await interaction.guild.bans.fetch(target.id).catch(() => null);
  if (existingBan) {
    return client.errNormal({ error: "That user is already banned from this server.", type: "editreply" }, interaction);
  }

  const member = await interaction.guild.members.fetch(target.id).catch(() => null);
  if (member) {
    const moderator = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const hierarchyError = getModerationHierarchyError(interaction.guild, moderator, member, "ban");
    if (hierarchyError) {
      return client.errNormal({ error: hierarchyError, type: "editreply" }, interaction);
    }
  }
  if (target.id === interaction.guild.ownerId) {
    return client.errNormal({ error: "The server owner cannot be banned.", type: "editreply" }, interaction);
  }

  try {
    await interaction.guild.members.ban(target.id, {
      reason: \`Banned by \${interaction.user.tag}: \${reason}\`,
      deleteMessageSeconds: 0,
    });
  } catch (error) {
    return client.errNormal({
      error: "Discord rejected the ban. Check role hierarchy and the bot's Ban Members permission.",
      type: "editreply",
    }, interaction);
  }

  let notified = false;
  try {
    await target.send({
      embeds: [
        client.templateEmbed()
          .setTitle("Server ban")
          .setDescription(\`You were banned from **\${interaction.guild.name}**.\`)
          .addFields({ name: "Reason", value: reason || "Not given", inline: false }),
      ],
      allowedMentions: { parse: [] },
    });
    notified = true;
  } catch {
    // DMs are optional; the ban remains successful when the user blocks DMs.
  }

  return client.succNormal({
    text: \`Successfully banned **\${target.tag || target.username}**.\`,
    fields: [
      { name: "Reason", value: reason || "Not given", inline: true },
      { name: "Notification", value: notified ? "DM delivered" : "DM could not be delivered", inline: true },
    ],
    type: "editreply",
  }, interaction);
};

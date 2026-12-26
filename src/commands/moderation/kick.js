const Discord = require("discord.js");
const { getModerationHierarchyError } = require("../../utils/moderationChecks");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const permission = await client.checkPerms({
    flags: [Discord.PermissionFlagsBits.KickMembers],
  }, interaction);
  if (permission === false) return;

  const target = interaction.options.getUser("user", true);
  const reason = (interaction.options.getString("reason") || "Not given").trim().slice(0, 500);

  if (target.id === interaction.user.id || target.id === client.user.id) {
    return client.errNormal({ error: "You cannot kick yourself or Strangle.", type: "editreply" }, interaction);
  }

  const member = await interaction.guild.members.fetch(target.id).catch(() => null);
  if (!member) {
    return client.errNormal({ error: "That user is not a member of this server.", type: "editreply" }, interaction);
  }

  const moderator = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  const hierarchyError = getModerationHierarchyError(interaction.guild, moderator, member, "kick");
  if (hierarchyError) {
    return client.errNormal({ error: hierarchyError, type: "editreply" }, interaction);
  }

  try {
    await member.kick(\`Kicked by \${interaction.user.tag}: \${reason}\`);
  } catch (error) {
    return client.errNormal({
      error: "Discord rejected the kick. Check role hierarchy and the bot's Kick Members permission.",
      type: "editreply",
    }, interaction);
  }

  let notified = false;
  try {
    await target.send({
      embeds: [
        client.templateEmbed()
          .setTitle("Server removal")
          .setDescription(\`You were kicked from **\${interaction.guild.name}**.\`)
          .addFields({ name: "Reason", value: reason || "Not given", inline: false }),
      ],
      allowedMentions: { parse: [] },
    });
    notified = true;
  } catch {
    // A failed DM does not undo a completed kick.
  }

  return client.succNormal({
    text: \`Successfully kicked **\${target.tag || target.username}**.\`,
    fields: [
      { name: "Reason", value: reason || "Not given", inline: true },
      { name: "Notification", value: notified ? "DM delivered" : "DM could not be delivered", inline: true },
    ],
    type: "editreply",
  }, interaction);
};

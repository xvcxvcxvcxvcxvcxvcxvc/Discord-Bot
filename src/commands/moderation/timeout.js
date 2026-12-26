const Discord = require("discord.js");
const { getModerationHierarchyError } = require("../../utils/moderationChecks");

const MAX_TIMEOUT_MINUTES = 40_320;

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const permission = await client.checkPerms({
    flags: [Discord.PermissionFlagsBits.ModerateMembers],
  }, interaction);
  if (permission === false) return;

  const target = interaction.options.getUser("user", true);
  const time = interaction.options.getInteger("time", true);
  const reason = (interaction.options.getString("reason", true) || "Not given").trim().slice(0, 500);

  if (!Number.isInteger(time) || time < 1 || time > MAX_TIMEOUT_MINUTES) {
    return client.errNormal({
      error: "Choose a timeout between 1 minute and 28 days.",
      type: "editreply",
    }, interaction);
  }
  if (target.id === interaction.user.id || target.id === client.user.id) {
    return client.errNormal({ error: "You cannot timeout yourself or Strangle.", type: "editreply" }, interaction);
  }

  const member = await interaction.guild.members.fetch(target.id).catch(() => null);
  if (!member) {
    return client.errNormal({ error: "That user is not a member of this server.", type: "editreply" }, interaction);
  }

  const moderator = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  const hierarchyError = getModerationHierarchyError(interaction.guild, moderator, member, "timeout");
  if (hierarchyError) {
    return client.errNormal({ error: hierarchyError, type: "editreply" }, interaction);
  }

  const expires = new Date(Date.now() + time * 60_000);
  try {
    await member.timeout(time * 60_000, reason);
  } catch (error) {
    return client.errNormal({
      error: "Discord rejected the timeout. Check role hierarchy and the bot's Moderate Members permission.",
      type: "editreply",
    }, interaction);
  }

  return client.succNormal({
    text: `Successfully timed out **${target.tag || target.username}**.`,
    fields: [
      { name: "Duration", value: `${time} minutes`, inline: true },
      { name: "Expires", value: `<t:${Math.floor(expires.getTime() / 1000)}:F>`, inline: true },
      { name: "Reason", value: reason || "Not given", inline: false },
    ],
    type: "editreply",
  }, interaction);
};

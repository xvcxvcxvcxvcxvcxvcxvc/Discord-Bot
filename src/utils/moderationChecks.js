const Discord = require("discord.js");

function getModerationHierarchyError(guild, moderator, target, action) {
  if (!guild || !moderator || !target) return "I couldn't verify the member or their role hierarchy.";
  if (target.id === guild.ownerId) return "The server owner cannot be moderated by this command.";
  if (moderator.id === target.id) return "You cannot use this moderation action on yourself.";

  const moderatorIsElevated =
    moderator.id === guild.ownerId ||
    Boolean(moderator.permissions?.has(Discord.PermissionFlagsBits.Administrator));

  if (!moderatorIsElevated) {
    const moderatorRole = moderator.roles?.highest;
    const targetRole = target.roles?.highest;
    if (!moderatorRole || !targetRole || moderatorRole.comparePositionTo(targetRole) <= 0) {
      return "Your highest role must be above the target's highest role.";
    }
  }

  const botCanAct = action === "ban"
    ? target.bannable
    : action === "kick"
      ? target.kickable
      : action === "timeout"
        ? target.moderatable
        : false;

  if (!botCanAct) {
    return "I cannot moderate that member. Check my permissions and make sure my highest role is above theirs.";
  }

  return null;
}

module.exports = { getModerationHierarchyError };

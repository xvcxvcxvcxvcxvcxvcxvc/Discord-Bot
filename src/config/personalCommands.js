// Commands exposed by Discord personal (user) installations.
// Keep this list intentionally conservative: every listed handler must work
// without a guild, member, or guild-specific database record.
const PERSONAL_ROOT_COMMANDS = Object.freeze(["avatar", "banner", "userinfo"]);

const PERSONAL_COMMANDS = Object.freeze({
  bot: Object.freeze(["changelogs", "info", "ping", "uptime"]),
  guild: Object.freeze(["userinfo"]),
  images: Object.freeze(["avatar", "banner"]),
  search: Object.freeze([
    "bing", "ddg", "google", "youtube", "corona", "crypto", "docs",
    "github", "roblox", "social", "hexcolour", "itunes", "npm",
    "steam", "translate", "weather",
  ]),
  tools: Object.freeze([
    "anagram", "calculator", "decode", "emojify", "encode", "enlarge",
    "mcskin", "mcstatus", "pwdgen", "qrcode", "remind", "sourcebin", "url",
  ]),
});

function supportsPersonalInstall(commandName) {
  return commandName === "help" || PERSONAL_ROOT_COMMANDS.includes(commandName) || Object.prototype.hasOwnProperty.call(PERSONAL_COMMANDS, commandName);
}

function isPersonalCommandAllowed(commandName, subcommand) {
  if (commandName === "help") return true;
  if (PERSONAL_ROOT_COMMANDS.includes(commandName)) return subcommand == null;
  if (subcommand === "help" && supportsPersonalInstall(commandName)) return true;
  const allowed = PERSONAL_COMMANDS[commandName];
  return Array.isArray(allowed) && typeof subcommand === "string" && allowed.includes(subcommand);
}

// Guild permission bitfields do not exist in DMs. Only commands explicitly
// audited for personal installs may bypass those guild-only permission checks.
function isPersonalPermissionContext(interaction) {
  if (interaction?.guildId || interaction?.guild) return false;
  if (!interaction?.isChatInputCommand?.()) return false;
  const subcommand = interaction.options?.getSubcommand?.(false);
  return isPersonalCommandAllowed(interaction.commandName, subcommand);
}

module.exports = {
  PERSONAL_COMMANDS,
  PERSONAL_ROOT_COMMANDS,
  supportsPersonalInstall,
  isPersonalCommandAllowed,
  isPersonalPermissionContext,
};

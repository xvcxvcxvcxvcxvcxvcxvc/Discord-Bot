const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const { PERSONAL_COMMANDS } = require("../../config/personalCommands");

const COMMANDS = {
  "root": [
    "activities",
    "afk",
    "announcement",
    "automod",
    "autosetup",
    "birthdays",
    "bot",
    "casino",
    "custom-commands",
    "config",
    "developers",
    "dm",
    "economy",
    "embed",
    "family",
    "fun",
    "games",
    "giveaway",
    "guild",
    "images",
    "invite",
    "invites",
    "levels",
    "messages",
    "moderation",
    "music",
    "notepad",
    "prefix",
    "profile",
    "radio",
    "reactionroles",
    "report",
    "search",
    "security",
    "serverstats",
    "setup",
    "soundboard",
    "stickymessages",
    "suggestions",
    "thanks",
    "tickets",
    "tools",
    "voice"
  ],
  "categories": [
    {
      "name": "AFK",
      "command": "afk",
      "items": [
        "list",
        "set"
      ]
    },
    {
      "name": "Announcements",
      "command": "announcement",
      "items": [
        "create",
        "edit"
      ]
    },
    {
      "name": "Auto Moderation",
      "command": "automod",
      "items": [
        "add",
        "antiinvite",
        "antilinks",
        "antispam",
        "display",
        "linkschannel",
        "remove"
      ]
    },
    {
      "name": "Auto Setup",
      "command": "autosetup",
      "items": [
        "customvoice",
        "fun",
        "games",
        "logs",
        "ticketpanel",
        "welcome"
      ]
    },
    {
      "name": "Birthdays",
      "command": "birthdays",
      "items": [
        "check",
        "delete",
        "list",
        "set"
      ]
    },
    {
      "name": "Bot",
      "command": "bot",
      "items": [
        "changelogs",
        "feedback",
        "info",
        "ping",
        "uptime"
      ]
    },
    {
      "name": "Casino",
      "command": "casino",
      "items": [
        "blackjack",
        "crash",
        "roulette",
        "slots"
      ]
    },
    {
      "name": "Configuration",
      "command": "config",
      "items": [
        "leavemessage",
        "levelmessage",
        "levels",
        "setchannelname",
        "setcolor",
        "setprefix",
        "setverify",
        "ticketmessage",
        "welcomemessage"
      ]
    },
    {
      "name": "Custom Commands",
      "command": "custom-commands",
      "items": [
        "add",
        "delete"
      ]
    },
    {
      "name": "Developer",
      "command": "developers",
      "items": [
        "badge",
        "ban",
        "credits",
        "eval",
        "servers"
      ]
    },
    {
      "name": "Direct Messages",
      "command": "dm",
      "items": [
        "all",
        "history",
        "optin",
        "send"
      ]
    },
    {
      "name": "Economy",
      "command": "economy",
      "items": [
        "additem",
        "addmoney",
        "balance",
        "beg",
        "buy",
        "clear",
        "crime",
        "daily",
        "deleteitem",
        "deposit",
        "fish",
        "hourly",
        "hunt",
        "leaderboard",
        "monthly",
        "pay",
        "present",
        "removemoney",
        "rob",
        "store",
        "weekly",
        "withdraw",
        "work",
        "yearly"
      ]
    },
    {
      "name": "Family",
      "command": "family",
      "items": [
        "adopt",
        "delete",
        "disown",
        "divorce",
        "family",
        "propose"
      ]
    },
    {
      "name": "Fun",
      "command": "fun",
      "items": [
        "ascii",
        "birdfact",
        "catfact",
        "cleverrate",
        "confused",
        "dinochrome",
        "dogfact",
        "epicgamerrate",
        "fact",
        "gif",
        "hack",
        "howgay",
        "hug",
        "kill",
        "koalafact",
        "lovemeter",
        "pandafact",
        "reverse",
        "rickroll",
        "roast",
        "say",
        "simprate",
        "stankrate",
        "sudo",
        "token",
        "worldclock",
        "xmas"
      ]
    },
    {
      "name": "Games",
      "command": "games",
      "items": [
        "8ball",
        "fasttype",
        "roll",
        "rps",
        "skipword",
        "snake",
        "trivia",
        "willyoupressthebutton",
        "wouldyourather"
      ]
    },
    {
      "name": "Giveaways",
      "command": "giveaway",
      "items": [
        "delete",
        "drop",
        "edit",
        "end",
        "pause",
        "reroll",
        "start",
        "unpause"
      ]
    },
    {
      "name": "Images",
      "command": "images",
      "items": [
        "ad",
        "avatar",
        "banner",
        "bed",
        "bird",
        "blur",
        "burn",
        "car",
        "cat",
        "clown",
        "clyde",
        "colorify",
        "darkness",
        "dog",
        "drake",
        "facepalm",
        "fox",
        "glass",
        "greyscale",
        "image",
        "invert",
        "kiss",
        "koala",
        "meme",
        "panda",
        "podium",
        "pooh",
        "redpanda",
        "spank",
        "triggered",
        "trumptweet",
        "tweet",
        "wallpaper",
        "wanted",
        "wasted"
      ]
    },
    {
      "name": "Invites",
      "command": "invites",
      "items": [
        "add",
        "leaderboard",
        "remove",
        "show"
      ]
    },
    {
      "name": "Leveling",
      "command": "levels",
      "items": [
        "createreward",
        "deletereward",
        "leaderboard",
        "rank",
        "rewards",
        "setlevel",
        "setxp"
      ]
    },
    {
      "name": "Messages",
      "command": "messages",
      "items": [
        "add",
        "createreward",
        "deletereward",
        "leaderboard",
        "remove",
        "rewards",
        "show"
      ]
    },
    {
      "name": "Moderation",
      "command": "moderation",
      "items": [
        "ban",
        "banlist",
        "clear",
        "clearuser",
        "demote",
        "kick",
        "lock",
        "lockdown",
        "nuke",
        "purge",
        "softban",
        "tempban",
        "timeout",
        "unban",
        "unlock",
        "unwarn",
        "warn",
        "warnings"
      ]
    },
    {
      "name": "Music",
      "command": "music",
      "items": [
        "bassboost",
        "clear",
        "loop",
        "lyrics",
        "pause",
        "play",
        "playing",
        "previous",
        "queue",
        "remove",
        "resume",
        "seek",
        "shuffle",
        "skip",
        "skipto",
        "stop",
        "volume"
      ]
    },
    {
      "name": "Notepad",
      "command": "notepad",
      "items": [
        "add",
        "delete",
        "edit",
        "notes"
      ]
    },
    {
      "name": "Profiles",
      "command": "profile",
      "items": [
        "aboutme",
        "addactor",
        "addartist",
        "addfood",
        "addhobby",
        "addmovie",
        "addpet",
        "addsong",
        "age",
        "bday",
        "color",
        "create",
        "delactor",
        "delartist",
        "delete",
        "delfood",
        "delhobby",
        "delmovie",
        "delpet",
        "delsong",
        "gender",
        "origin",
        "profile",
        "status"
      ]
    },
    {
      "name": "Radio",
      "command": "radio",
      "items": [
        "play",
        "playing",
        "stop"
      ]
    },
    {
      "name": "Reaction Roles",
      "command": "reactionroles",
      "items": [
        "add",
        "button",
        "delete",
        "list",
        "menu"
      ]
    },
    {
      "name": "Search",
      "command": "search",
      "items": [
        "bing",
        "corona",
        "crypto",
        "ddg",
        "docs",
        "github",
        "google",
        "hexcolour",
        "itunes",
        "npm",
        "roblox",
        "social",
        "steam",
        "translate",
        "weather",
        "youtube"
      ]
    },
    {
      "name": "Server & Members",
      "command": "guild",
      "items": [
        "channelinfo",
        "emojis",
        "info",
        "inviteinfo",
        "members",
        "oldestmember",
        "roleinfo",
        "stealemoji",
        "userinfo",
        "youngestmember"
      ]
    },
    {
      "name": "Server Statistics",
      "command": "serverstats",
      "items": [
        "animated-emoji",
        "boosts",
        "bots",
        "channels",
        "emoji",
        "members",
        "news-channels",
        "roles",
        "stage-channels",
        "static-emoji",
        "text-channels",
        "tier",
        "time",
        "voice-channels"
      ]
    },
    {
      "name": "Setup",
      "command": "setup",
      "items": [
        "customvoice",
        "deletesetup",
        "fun",
        "games",
        "logs",
        "ticketpanel",
        "tickets",
        "welcomechannels",
        "welcomerole"
      ]
    },
    {
      "name": "Soundboard",
      "command": "soundboard",
      "items": [
        "dancememe",
        "defaultdance",
        "despacito",
        "discordcall",
        "discordjoin",
        "discordleave",
        "discordnotification",
        "elevator",
        "fbi",
        "jeff",
        "lambo",
        "missionfailed",
        "moaning",
        "nani",
        "nyancat",
        "ohh",
        "reee",
        "rickastley",
        "rimshot",
        "roblox",
        "running",
        "shotdown",
        "spongebob",
        "startup",
        "thomas",
        "tobecontinued",
        "wegothim",
        "windowserror",
        "windowsshutdown",
        "windowsstartup",
        "wow",
        "yeet"
      ]
    },
    {
      "name": "Sticky Messages",
      "command": "stickymessages",
      "items": [
        "messages",
        "stick",
        "unstick"
      ]
    },
    {
      "name": "Suggestions",
      "command": "suggestions",
      "items": [
        "accept",
        "deny",
        "send"
      ]
    },
    {
      "name": "Thanks",
      "command": "thanks",
      "items": [
        "check",
        "thanks"
      ]
    },
    {
      "name": "Tickets",
      "command": "tickets",
      "items": [
        "add",
        "claim",
        "close",
        "create",
        "delete",
        "information",
        "lower",
        "notice",
        "open",
        "raise",
        "remove",
        "rename",
        "transcript",
        "unclaim"
      ]
    },
    {
      "name": "Tools",
      "command": "tools",
      "items": [
        "anagram",
        "button",
        "calculator",
        "decode",
        "emojify",
        "encode",
        "enlarge",
        "mcskin",
        "mcstatus",
        "pwdgen",
        "qrcode",
        "remind",
        "review",
        "sourcebin",
        "url"
      ]
    },
    {
      "name": "Voice Channels",
      "command": "voice",
      "items": [
        "claim",
        "help",
        "hide",
        "kick",
        "limit",
        "lock",
        "permit",
        "rename",
        "revoke",
        "show",
        "transfer",
        "unlock"
      ]
    }
  ]
};

function buildOverview(client, personalOnly = false) {
  const categories = getVisibleCategories(personalOnly);
  const rootCommands = personalOnly
    ? ["help", ...Object.keys(PERSONAL_COMMANDS)]
    : COMMANDS.root;
  const embed = new EmbedBuilder()
    .setColor(client.config.colors.normal)
    .setAuthor({ name: "STRANGLE  /  COMMAND DIRECTORY", iconURL: client.user.displayAvatarURL({ size: 128 }) })
    .setDescription(
      (personalOnly
        ? "**Your Strangle personal-app commands.**\nChoose a category to see what you can run in DMs and private channels.\n\n"
        : "**Every Strangle feature, organized into its own category.**\nChoose a category from either dropdown below to open its command list. You can use these commands with slash commands or your server's configured prefix.\n\n") +
      "**AVAILABLE CATEGORIES**\n" +
      categories.map((category) => `• **${category.name}** — ${category.items.length} commands`).join("\n")
    )
    .addFields({
      name: "CORE COMMANDS",
      value: rootCommands.map(name => `/${name}`).join("  ·  ").slice(0, 1024),
      inline: false
    })
    .setFooter({ text: `STRANGLE  /  ${categories.length} FEATURE CATEGORIES` })
    .setTimestamp();

  return { embeds: [embed], components: buildControls(0, personalOnly) };
}

function getVisibleCategories(personalOnly = false) {
  if (!personalOnly) return COMMANDS.categories;

  return COMMANDS.categories
    .filter((category) => Object.prototype.hasOwnProperty.call(PERSONAL_COMMANDS, category.command))
    .map((category) => ({
      ...category,
      items: category.items.filter((item) => PERSONAL_COMMANDS[category.command].includes(item)),
    }));
}

function buildControls(selectedCategory = null, personalOnly = false) {
  const categories = getVisibleCategories(personalOnly);
  const firstGroup = categories.slice(0, 25);
  const secondGroup = categories.slice(25);
  const rows = [];

  if (firstGroup.length) {
    rows.push(new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("strangle-help-category-a")
        .setPlaceholder("Browse feature categories")
        .addOptions(firstGroup.map((category, index) => ({
          label: category.name.slice(0, 100),
          description: `${category.items.length} commands`.slice(0, 100),
          value: String(index),
          default: selectedCategory === index
        })))
    ));
  }

  if (secondGroup.length) {
    rows.push(new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("strangle-help-category-b")
        .setPlaceholder("More feature categories")
        .addOptions(secondGroup.map((category, index) => ({
          label: category.name.slice(0, 100),
          description: `${category.items.length} commands`.slice(0, 100),
          value: String(index + 25),
          default: selectedCategory === index + 25
        })))
    ));
  }

  rows.push(new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("strangle-help-overview")
      .setLabel("All categories")
      .setStyle(ButtonStyle.Secondary)
  ));
  return rows;
}

function buildCategory(client, categoryIndex, personalOnly = false) {
  const categories = getVisibleCategories(personalOnly);
  const category = categories[categoryIndex];
  if (!category) return buildOverview(client, personalOnly);

  const commandLines = category.items.map(item => `• \`/${category.command} ${item}\``);
  const embed = new EmbedBuilder()
    .setColor(client.config.colors.normal)
    .setAuthor({ name: "STRANGLE  /  FEATURE DIRECTORY", iconURL: client.user.displayAvatarURL({ size: 128 }) })
    .setTitle(category.name.toUpperCase())
    .setDescription(
      `**${category.items.length} commands in this category.**\n\n` +
      commandLines.join("\n") +
      (personalOnly
        ? "\n\nThese commands are available as slash commands in DMs and private channels."
        : "\n\nUse the same command with your server's prefix to run it as a message command.")
    )
    .setFooter({ text: `STRANGLE  /  CATEGORY ${categoryIndex + 1} OF ${categories.length}` })
    .setTimestamp();

  return { embeds: [embed], components: buildControls(categoryIndex, personalOnly) };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show all Strangle commands, organized by category."),

  run: async (client, interaction) => {
    const personalOnly = !interaction.guildId || !client.guilds.cache.has(interaction.guildId);
    const message = await interaction.reply({ ...buildOverview(client, personalOnly), fetchReply: true });
    const collector = message.createMessageComponentCollector({
      filter: component => component.user.id === interaction.user.id,
      time: 300000
    });

    collector.on("collect", async component => {
      try {
        if (component.customId === "strangle-help-overview") {
          await component.update(buildOverview(client, personalOnly));
          return;
        }

        if (
          component.customId === "strangle-help-category-a" ||
          component.customId === "strangle-help-category-b"
        ) {
          const categoryIndex = Number(component.values?.[0]);
          if (!Number.isInteger(categoryIndex) || !COMMANDS.categories[categoryIndex]) {
            await component.reply({ content: "That category is no longer available.", ephemeral: true });
            return;
          }
          await component.update(buildCategory(client, categoryIndex, personalOnly));
        }
      } catch (error) {
        client.logger?.error?.("Help category navigation failed", error);
        if (!component.replied && !component.deferred) {
          await component.reply({ content: "I couldn't open that category. Please try again.", ephemeral: true }).catch(() => {});
        }
      }
    });

    collector.on("end", async () => {
      try {
        await message.edit({ components: [] });
      } catch {}
    });
  },
  COMMANDS,
  getVisibleCategories,
};

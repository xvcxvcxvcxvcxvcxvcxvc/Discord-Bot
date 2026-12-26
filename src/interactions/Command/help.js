const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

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
    "commands",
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
        "history",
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
      "name": "Server Settings",
      "command": "prefix",
      "items": [
        "new"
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

const PAGE_SIZE = 7;

function buildPage(client, page) {
  const pages = Math.ceil(COMMANDS.categories.length / PAGE_SIZE);
  const start = page * PAGE_SIZE;
  const categories = COMMANDS.categories.slice(start, start + PAGE_SIZE);
  const embed = new EmbedBuilder()
    .setColor(client.config.colors.normal)
    .setAuthor({ name: "STRANGLE  /  COMMAND DIRECTORY", iconURL: client.user.displayAvatarURL({ size: 128 }) })
    .setDescription(
      "**Everything your server needs, in one place.**\n" +
      "Use the slash commands below. Commands marked `help` open their category-specific guide.\n\n" +
      "**CORE COMMANDS**\n" + COMMANDS.root.map(name => `\`/${name}\``).join("  ·  ")
    )
    .addFields(categories.map(category => ({
      name: category.name.toUpperCase(),
      value: category.items.map(item => `\`/${category.command} ${item}\``).join("  ·  ").slice(0, 1024),
      inline: false
    })))
    .setFooter({ text: `STRANGLE  /  PAGE ${page + 1} OF ${pages}  •  ${COMMANDS.categories.length} CATEGORIES` })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("strangle-help-prev").setLabel("Previous").setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
    new ButtonBuilder().setCustomId("strangle-help-next").setLabel("Next").setStyle(ButtonStyle.Secondary).setDisabled(page >= pages - 1)
  );
  return { embeds: [embed], components: [row] };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show all Strangle commands, organized by category."),

  run: async (client, interaction) => {
    const pages = Math.ceil(COMMANDS.categories.length / PAGE_SIZE);
    let page = 0;
    const message = await interaction.reply({ ...buildPage(client, page), fetchReply: true });
    const collector = message.createMessageComponentCollector({
      filter: button => button.user.id === interaction.user.id,
      time: 180000
    });

    collector.on("collect", async button => {
      if (button.customId === "strangle-help-prev") page = Math.max(0, page - 1);
      if (button.customId === "strangle-help-next") page = Math.min(pages - 1, page + 1);
      await button.update(buildPage(client, page));
    });

    collector.on("end", async () => {
      try {
        await message.edit({ components: [] });
      } catch {}
    });
  },
};

const Discord = require("discord.js");
const mongoose = require("mongoose");
const fs = require("fs");
const createWebhook = require("./utils/webhook");
const safeWebhook = require("./utils/safeWebhook");

const { Connectors } = require("shoukaku");
const { Kazagumo } = require("kazagumo");
const Spotify = require('kazagumo-spotify');

// Discord client
/**
 * @type {import("./typings.d").Client}
 */
const client = new Discord.Client({
    allowedMentions: {
        parse: ["users", "roles"],
        repliedUser: true,
    },
    autoReconnect: true,
    disabledEvents: ["TYPING_START"],
    partials: [
        Discord.Partials.Channel,
        Discord.Partials.GuildMember,
        Discord.Partials.Message,
        Discord.Partials.Reaction,
        Discord.Partials.User,
        Discord.Partials.GuildScheduledEvent,
    ],
    intents: [
        Discord.GatewayIntentBits.Guilds,
        Discord.GatewayIntentBits.GuildMembers,
        Discord.GatewayIntentBits.GuildBans,
        Discord.GatewayIntentBits.GuildEmojisAndStickers,
        Discord.GatewayIntentBits.GuildIntegrations,
        Discord.GatewayIntentBits.GuildWebhooks,
        Discord.GatewayIntentBits.GuildInvites,
        Discord.GatewayIntentBits.GuildVoiceStates,
        Discord.GatewayIntentBits.GuildMessages,
        Discord.GatewayIntentBits.GuildMessageReactions,
        Discord.GatewayIntentBits.GuildMessageTyping,
        Discord.GatewayIntentBits.DirectMessages,
        Discord.GatewayIntentBits.DirectMessageReactions,
        Discord.GatewayIntentBits.DirectMessageTyping,
        Discord.GatewayIntentBits.GuildScheduledEvents,
        Discord.GatewayIntentBits.MessageContent,
    ],
    restTimeOffset: 0,
});

client.player = new Kazagumo(
    {
        defaultSearchEngine: "youtube",
        send: (guildId, payload) => {
            const guild = client.guilds.cache.get(guildId);
            if (guild) guild.shard.send(payload);
        },
        plugins: process.env.SPOTIFY_CLIENT_ID ? [new Spotify({
            clientId: process.env.SPOTIFY_CLIENT_ID,
            clientSecret: process.env.SPOTIFY_CLIENT_SECRET
        })] : []
    },
    new Connectors.DiscordJS(client),
    [
        {
            name: "Lavalink 1",
            url:
                (process.env.LAVALINK_HOST ?? "lavalinkv4.serenetia.com") +
                ":" +
                (process.env.LAVALINK_PORT ?? 80),
            auth:
                process.env.LAVALINK_PASSWORD ?? "https://seretia.link/discord",
            secure: process.env.LAVALINK_SECURE === "true" ? true : false,
        },
    ],
    {
        resume: true,
        resumeTimeout: 30,
        reconnectTries: 5,
    },
);

const musicEvents = {
    playerStart: require("./music/trackStart"),
    playerEmpty: require("./music/queueEnd"),
    playerMoved: require("./music/playerMove"),
    playerClosed: require("./music/playerDisconnect"),
};
for (const [name, event] of Object.entries(musicEvents)) {
    client.player.on(name, event.bind(null, client));
}
client.player.shoukaku.on("ready", require("./music/ready").bind(null, client));
client.player.shoukaku.on("error", require("./music/error").bind(null, client));

// Connect to database
const databaseReady = require("./database/connect")();

// Client settings
client.config = require("./config/bot");
client.changelogs = require("./config/changelogs");
client.emotes = require("./config/emojis.json");
client.webhooks = require("./config/webhooks.json");
const webHooksArray = [
    "startLogs",
    "shardLogs",
    "errorLogs",
    "dmLogs",
    "voiceLogs",
    "serverLogs",
    "serverLogs2",
    "commandLogs",
    "consoleLogs",
    "warnLogs",
    "voiceErrorLogs",
    "creditLogs",
    "evalLogs",
    "interactionLogs",
];
// Check if .env webhook_id and webhook_token are set
if (process.env.WEBHOOK_ID && process.env.WEBHOOK_TOKEN) {
    for (const webhookName of webHooksArray) {
        client.webhooks[webhookName].id = process.env.WEBHOOK_ID;
        client.webhooks[webhookName].token = process.env.WEBHOOK_TOKEN;
    }
}

client.commands = new Discord.Collection();
client.playerManager = new Map();
client.queue = new Map();

// Webhooks
const consoleLogs = safeWebhook(createWebhook(client.webhooks.consoleLogs), "CONSOLE LOGS");

const warnLogs = safeWebhook(createWebhook(client.webhooks.warnLogs), "WARNING LOGS");

// Load handlers
fs.readdirSync("./src/handlers").forEach((dir) => {
    fs.readdirSync(`./src/handlers/${dir}`).forEach((handler) => {
        require(`./handlers/${dir}/${handler}`)(client);
    });
});

// Close Discord and MongoDB cleanly when Railway, Docker, or the host stops the process.
let shutdownStarted = false;
async function shutdown(signal) {
    if (shutdownStarted) return;
    shutdownStarted = true;
    console.log("[STRANGLE SHUTDOWN] Received " + signal + "; closing services...");

    if (client._strangleReminderTimer) clearInterval(client._strangleReminderTimer);
    if (client._strangleTempBanTimer) clearInterval(client._strangleTempBanTimer);

    try {
        await client.destroy();
    } catch (error) {
        console.warn("[STRANGLE SHUTDOWN] Discord client cleanup failed:", error?.message || error);
    }

    try {
        await mongoose.disconnect();
    } catch (error) {
        console.warn("[STRANGLE SHUTDOWN] MongoDB cleanup failed:", error?.message || error);
    }

    console.log("[STRANGLE SHUTDOWN] Services closed.");
}

process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.once("SIGINT", () => void shutdown("SIGINT"));

// Wait for MongoDB before accepting interactions so commands never race startup.
databaseReady
    .then(() => {
        if (!process.env.DISCORD_TOKEN) {
            throw new Error("Missing Discord bot token. Set DISCORD_TOKEN in your hosting environment.");
        }
        return client.login(process.env.DISCORD_TOKEN);
    })
    .catch((error) => {
        console.error("[STRANGLE STARTUP FAILED]", error);
        process.exit(1);
    });

process.on("unhandledRejection", (error) => {
    console.error("Unhandled promise rejection:", error);
    if (error)
        if (error.length > 950)
            error = error.slice(0, 950) + "... view console for details";
    if (error.stack)
        if (error.stack.length > 950)
            error.stack =
                error.stack.slice(0, 950) + "... view console for details";
    if (!error.stack) return;
    const embed = new Discord.EmbedBuilder()
        .setTitle(`🚨 Unhandled promise rejection`)
        .addFields([
            {
                name: "Error",
                value: error ? Discord.codeBlock(error) : "No error",
            },
            {
                name: "Stack error",
                value: error.stack
                    ? Discord.codeBlock(error.stack)
                    : "No stack error",
            },
        ])
        .setColor(client.config.colors.normal);
    consoleLogs
        .send({
            username: "Strangle Logs",
            embeds: [embed],
        })
        .catch(() => {
            console.log("Error sending unhandledRejection to webhook");
            console.log(error);
        });
});

process.on("warning", (warn) => {
    console.warn("Warning:", warn);
    const embed = new Discord.EmbedBuilder()
        .setTitle(`🚨 New warning found`)
        .addFields([
            {
                name: `Warn`,
                value: `\`\`\`${warn}\`\`\``,
            },
        ])
        .setColor(client.config.colors.normal);
    warnLogs
        .send({
            username: "Strangle Logs",
            embeds: [embed],
        })
        .catch(() => {
            console.log("Error sending warning to webhook");
            console.log(warn);
        });
});

client.on(Discord.ShardEvents.Error, (error) => {
    console.log(error);
    if (error)
        if (error.length > 950)
            error = error.slice(0, 950) + "... view console for details";
    if (error.stack)
        if (error.stack.length > 950)
            error.stack =
                error.stack.slice(0, 950) + "... view console for details";
    if (!error.stack) return;
    const embed = new Discord.EmbedBuilder()
        .setTitle(`🚨 A websocket connection encountered an error`)
        .addFields([
            {
                name: `Error`,
                value: `\`\`\`${error}\`\`\``,
            },
            {
                name: `Stack error`,
                value: `\`\`\`${error.stack}\`\`\``,
            },
        ])
        .setColor(client.config.colors.normal);
    consoleLogs.send({
        username: "Strangle Logs",
        embeds: [embed],
    });
});

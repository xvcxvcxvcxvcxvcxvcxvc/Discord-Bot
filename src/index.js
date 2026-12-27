const Discord = require("discord.js");
const { Chalk } = require("chalk");
const chalk = new Chalk();
const createWebhook = require("./utils/webhook");
const safeWebhook = require("./utils/safeWebhook");

require("dotenv").config();
const axios = require("axios");
const Topgg = require("@top-gg/sdk");
// Optional release check. Keep startup offline by default; set STRANGLE_RELEASES_URL to enable it.
if (process.env.STRANGLE_RELEASES_URL) {
    axios
        .get(process.env.STRANGLE_RELEASES_URL, { timeout: 5000 })
        .then((res) => {
            const latestTag = String(res.data?.tag_name || "").replace(/^v/, "");
            const currentTag = String(require(`${process.cwd()}/package.json`).version || "").replace(/^v/, "");
            if (latestTag && latestTag !== currentTag) {
                console.log(
                    chalk.white("[STRANGLE UPDATE]"),
                    chalk.gray(`A release is available: ${currentTag} -> ${latestTag}`),
                );
            }
        })
        .catch(() => {
            console.log(chalk.gray("[STRANGLE] Release check unavailable; continuing startup."));
        });
}

const webhook = require("./config/webhooks.json");
const config = require("./config/bot.js");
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
        webhook[webhookName].id = process.env.WEBHOOK_ID;
        webhook[webhookName].token = process.env.WEBHOOK_TOKEN;
    }
}

const startLogs = safeWebhook(createWebhook(webhook.startLogs), "STARTLOGS");

const shardLogs = safeWebhook(createWebhook(webhook.shardLogs), "SHARDLOGS");

const manager = new Discord.ShardingManager("./src/bot.js", {
    totalShards: "auto",
    token: process.env.DISCORD_TOKEN,
    respawn: true,
    execArgv: ["--trace-warnings"],
});
if (process.env.TOPGG_TOKEN) {
    const topggClient = new Topgg.Api(process.env.TOPGG_TOKEN);

    const postTopggMetrics = async () => {
        try {
            const shardGuildCounts = await manager.broadcastEval(
                (shardClient) => shardClient.guilds.cache.size,
            );
            const serverCount = shardGuildCounts.reduce(
                (total, count) => total + Number(count || 0),
                0,
            );

            await topggClient.postMetrics({
                serverCount,
                shardCount: manager.totalShards || 0,
            });
        } catch (error) {
            console.warn("[STRANGLE TOP.GG] Metrics update failed:", error?.message || error);
        }
    };

    const metricsTimer = setInterval(() => {
        void postTopggMetrics();
    }, 30 * 60 * 1000);
    metricsTimer.unref?.();

    const commandSyncTimer = setTimeout(() => {
        void (async () => {
            try {
                const commands = await manager.broadcastEval(
                    async (shardClient) => {
                        return (await shardClient.application.commands.fetch()).map(
                            (command) => command.toJSON(),
                        );
                    },
                    { shard: 0 },
                );

                await topggClient.postCommands(commands);
                await postTopggMetrics();
            } catch (error) {
                console.warn("[STRANGLE TOP.GG] Command sync failed:", error?.message || error);
            }
        })();
    }, 10_000);
    commandSyncTimer.unref?.();
}

console.clear();
console.log(
    chalk.blue(chalk.bold(`System`)),
    chalk.white(`>>`),
    chalk.green(`Starting up`),
    chalk.white(`...`),
);
console.log(`\u001b[0m`);
console.log(chalk.white(`STRANGLE | ${new Date().getFullYear()}`));
console.log(chalk.gray(`COMMUNITY MANAGEMENT SYSTEM`));
console.log(`\u001b[0m`);
console.log(`\u001b[0m`);
console.log(
    chalk.blue(chalk.bold(`System`)),
    chalk.white(`>>`),
    chalk.white(`Version ${require(`${process.cwd()}/package.json`).version}`),
    chalk.green(`loaded`),
);
console.log(`\u001b[0m`);

manager.on("shardCreate", (shard) => {
    let embed = new Discord.EmbedBuilder()
        .setTitle(`🆙 Launching shard`)
        .setDescription(`A shard has just been launched`)
        .setFields([
            {
                name: "🆔 ID",
                value: `${shard.id + 1}/${manager.totalShards}`,
                inline: true,
            },
            {
                name: `📃 State`,
                value: `Starting up...`,
                inline: true,
            },
        ])
        .setColor(config.colors.normal);
    startLogs.send({
        username: "Strangle Logs",
        embeds: [embed],
    });

    console.log(
        chalk.blue(chalk.bold(`System`)),
        chalk.white(`>>`),
        chalk.green(`Starting`),
        chalk.red(`Shard #${shard.id + 1}`),
        chalk.white(`...`),
    );
    console.log(`\u001b[0m`);

    shard.on("death", (process) => {
        const embed = new Discord.EmbedBuilder()
            .setTitle(
                `🚨 Closing shard ${shard.id + 1}/${manager.totalShards} unexpectedly`,
            )
            .setFields([
                {
                    name: "🆔 ID",
                    value: `${shard.id + 1}/${manager.totalShards}`,
                },
            ])
            .setColor(config.colors.normal);
        shardLogs.send({
            username: "Strangle Logs",
            embeds: [embed],
        });

        if (process.exitCode === null) {
            const embed = new Discord.EmbedBuilder()
                .setTitle(
                    `🚨 Shard ${shard.id + 1}/${manager.totalShards} exited with NULL error code!`,
                )
                .setFields([
                    {
                        name: "PID",
                        value: `\`${process.pid}\``,
                    },
                    {
                        name: "Exit code",
                        value: `\`${process.exitCode}\``,
                    },
                ])
                .setColor(config.colors.normal);
            shardLogs.send({
                username: "Strangle Logs",
                embeds: [embed],
            });
        }
    });

    shard.on("shardDisconnect", (event) => {
        const embed = new Discord.EmbedBuilder()
            .setTitle(
                `🚨 Shard ${shard.id + 1}/${manager.totalShards} disconnected`,
            )
            .setDescription("Dumping socket close event...")
            .setColor(config.colors.normal);
        shardLogs.send({
            username: "Strangle Logs",
            embeds: [embed],
        });
    });

    shard.on("shardReconnecting", () => {
        const embed = new Discord.EmbedBuilder()
            .setTitle(
                `🚨 Reconnecting shard ${shard.id + 1}/${manager.totalShards}`,
            )
            .setColor(config.colors.normal);
        shardLogs.send({
            username: "Strangle Logs",
            embeds: [embed],
        });
    });
});

manager.spawn();

// Private server-to-server API used by the authenticated Strangle dashboard.
require("./utils/dashboardApi")(manager);

// Webhooks
const consoleLogs = safeWebhook(createWebhook(webhook.consoleLogs), "CONSOLELOGS");
const warnLogs = safeWebhook(createWebhook(webhook.warnLogs), "WARNLOGS");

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
        ]);
    consoleLogs
        .send({
            username: "Strangle Logs",
            embeds: [embed],
        })
        .catch(() => {
            console.log("Error sending unhandled promise rejection to webhook");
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
        ]);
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

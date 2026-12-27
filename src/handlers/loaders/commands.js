const Discord = require("discord.js");
const { REST, Routes } = require("discord.js");
const { Chalk } = require("chalk");
const chalk = new Chalk();
const fs = require("fs");
const path = require("path");
const createWebhook = require("../../utils/webhook");
const { supportsPersonalInstall } = require("../../config/personalCommands");

module.exports = (client) => {
    // Attach the same command modules used by Discord's interaction handler.
    client.executeDashboardCommand = require("../../utils/dashboardCommandExecutor")(client);
    const interactionLogs = createWebhook(client.webhooks.interactionLogs);
    const commands = [];
    const commandDirectory = path.join(process.cwd(), "src", "interactions");

    if ((client.shard?.ids?.[0] ?? 0) === 0) {
        console.log(chalk.blue(chalk.bold("System")), chalk.white(">>"), chalk.green("Loading commands..."));
    }

    for (const directory of fs.readdirSync(commandDirectory, { withFileTypes: true })) {
        if (!directory.isDirectory()) continue;

        const fullDirectory = path.join(commandDirectory, directory.name);
        const commandFiles = fs.readdirSync(fullDirectory).filter((file) => file.endsWith(".js"));

        if (client.shard.ids[0] === 0) {
            console.log(
                chalk.blue(chalk.bold("System")),
                chalk.white(">>"),
                chalk.red(String(commandFiles.length)),
                chalk.green("commands of"),
                chalk.red(directory.name),
                chalk.green("loaded"),
            );
        }

        for (const file of commandFiles) {
            const command = require(path.join(fullDirectory, file));
            if (!command?.data?.name || typeof command.run !== "function") {
                throw new TypeError(`Invalid command module: ${path.join(directory.name, file)}`);
            }

            client.commands.set(command.data.name, command);
            const json = command.data.toJSON();

            // Guild-only commands stay guild-only. Personal installs are enabled
            // only for command groups with an explicit DM-safe handler allowlist.
            if (supportsPersonalInstall(json.name)) {
                json.integration_types = [0, 1]; // Guild install + user install.
                json.contexts = [0, 1, 2]; // Guild + bot DM + private channel.
            } else {
                json.integration_types = [0];
                json.contexts = [0];
            }
            commands.push(json);
        }
    }

    // Every shard loads the local command modules, but only shard zero may
    // register global commands. Concurrent PUTs from all shards race each other.
    const shardId = Number(client.shard?.ids?.[0] ?? 0);
    if (shardId !== 0) return;

    const duplicateNames = commands
        .map((command) => command.name)
        .filter((name, index, all) => all.indexOf(name) !== index);
    if (duplicateNames.length) {
        console.error("[STRANGLE COMMAND REGISTRATION] Duplicate application command names:", [...new Set(duplicateNames)].join(", "));
        return;
    }

    const requiredProfileCommands = ["avatar", "banner", "userinfo"];
    const missingProfileCommands = requiredProfileCommands.filter(
        (name) => !commands.some((command) => command.name === name),
    );
    if (missingProfileCommands.length) {
        console.error("[STRANGLE COMMAND REGISTRATION] Profile commands were not loaded:", missingProfileCommands.join(", "));
        return;
    }

    if (!process.env.DISCORD_TOKEN) {
        console.error("[STRANGLE COMMAND REGISTRATION] DISCORD_TOKEN is missing; commands were not synced.");
        return;
    }
    if (!client.config?.discord?.id) {
        console.error("[STRANGLE COMMAND REGISTRATION] Discord application ID is missing; commands were not synced.");
        return;
    }

    const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
    (async () => {
        try {
            const startEmbed = new Discord.EmbedBuilder()
                .setDescription("Refreshing Strangle application commands...")
                .setColor(client.config.colors.normal);
            await interactionLogs.send({ username: "Strangle Logs", embeds: [startEmbed] }).catch(() => {});

            const registered = await rest.put(Routes.applicationCommands(client.config.discord.id), { body: commands });
            if (!Array.isArray(registered)) {
                throw new Error("Discord did not return the registered application-command list.");
            }
            const registeredNames = new Set(registered.map((command) => command.name));
            const missingAfterSync = requiredProfileCommands.filter((name) => !registeredNames.has(name));
            if (missingAfterSync.length) {
                throw new Error("Discord sync completed without these profile commands: " + missingAfterSync.join(", "));
            }
            console.log("[STRANGLE COMMAND REGISTRATION] Verified /avatar, /banner, and /userinfo. Registered " + registered.length + " global commands.");

            const completeEmbed = new Discord.EmbedBuilder()
                .setDescription(`Successfully registered ${commands.length} application commands.`)
                .setColor(client.config.colors.normal);
            await interactionLogs.send({ username: "Strangle Logs", embeds: [completeEmbed] }).catch(() => {});
        } catch (error) {
            console.error("[STRANGLE COMMAND REGISTRATION]", error);
            const errorEmbed = new Discord.EmbedBuilder()
                .setDescription("Application command registration failed. Check the bot logs.")
                .setColor(client.config.colors.error);
            await interactionLogs.send({ username: "Strangle Logs", embeds: [errorEmbed] }).catch(() => {});
        }
    })();
};

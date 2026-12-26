const Discord = require("discord.js");
const { REST, Routes } = require("discord.js");
const { Chalk } = require("chalk");
const chalk = new Chalk();
const fs = require("fs");
const path = require("path");
const createWebhook = require("../../utils/webhook");
const { supportsPersonalInstall } = require("../../config/personalCommands");

module.exports = (client) => {
    const interactionLogs = createWebhook(client.webhooks.interactionLogs);
    const commands = [];
    const commandDirectory = path.join(process.cwd(), "src", "interactions");

    if (client.shard.ids[0] === 0) {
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
    if (client.shard.ids[0] !== 0) return;

    const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
    (async () => {
        try {
            const startEmbed = new Discord.EmbedBuilder()
                .setDescription("Refreshing Strangle application commands...")
                .setColor(client.config.colors.normal);
            await interactionLogs.send({ username: "Strangle Logs", embeds: [startEmbed] }).catch(() => {});

            await rest.put(Routes.applicationCommands(client.config.discord.id), { body: commands });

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

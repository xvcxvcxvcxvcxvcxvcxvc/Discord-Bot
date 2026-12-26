const Discord = require('discord.js');
const { REST } = require('discord.js');
const { Routes } = require('discord.js');
const { Chalk } = require('chalk');
const chalk = new Chalk();

const fs = require('fs');
const createWebhook = require("../../utils/webhook");

module.exports = (client) => {
    const interactionLogs = createWebhook(client.webhooks.interactionLogs);
    const commands = [];

    if (client.shard.ids[0] === 0) console.log(chalk.blue(chalk.bold(`System`)), (chalk.white(`>>`)), (chalk.green(`Loading commands`)), (chalk.white(`...`)))
    if (client.shard.ids[0] === 0) console.log(`\u001b[0m`);

    fs.readdirSync('./src/interactions').forEach(dirs => {
        const commandFiles = fs.readdirSync(`./src/interactions/${dirs}`).filter(files => files.endsWith('.js'));
        if (client.shard.ids[0] === 0) console.log(chalk.blue(chalk.bold(`System`)), (chalk.white(`>>`)), chalk.red(`${commandFiles.length}`), (chalk.green(`commands of`)), chalk.red(`${dirs}`), (chalk.green(`loaded`)));

        for (const file of commandFiles) {
            const command = require(`${process.cwd()}/src/interactions/${dirs}/${file}`);
            client.commands.set(command.data.name, command);

            // Register commands for both server installs and personal (user) installs.
            // Discord contexts: 0 = guild, 1 = bot DM, 2 = private channel.
            const json = command.data.toJSON();
            json.integration_types = [0, 1];
            json.contexts = [0, 1, 2];
            commands.push(json);
        }
    });

    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    (async () => {
        try {
            const embed = new Discord.EmbedBuilder()
                .setDescription(`Started refreshing application (/) commands for server and user installs.`)
                .setColor(client.config.colors.normal);
            interactionLogs.send({ username: 'Strangle Logs', embeds: [embed] });

            await rest.put(Routes.applicationCommands(client.config.discord.id), { body: commands });

            const embedFinal = new Discord.EmbedBuilder()
                .setDescription(`Successfully reloaded ${commands.length} application (/) commands with user-install support.`)
                .setColor(client.config.colors.normal);
            interactionLogs.send({ username: 'Strangle Logs', embeds: [embedFinal] });
        } catch (error) {
            console.error("[STRANGLE COMMAND REGISTRATION]", error);
            const embed = new Discord.EmbedBuilder()
                .setDescription("Application command registration failed. Check the bot logs.")
                .setColor(client.config.colors.normal);
            interactionLogs.send({ username: 'Strangle Logs', embeds: [embed] }).catch(() => {});
        }
    })();
}

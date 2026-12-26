const Discord = require('discord.js');
const fetch = require("node-fetch");
const fs = require("fs");
const path = require("path");

const Functions = require("../../database/models/functions");
const VoiceSchema = require("../../database/models/voiceChannels");
module.exports = async (client) => {
    //----------------------------------------------------------------//
    //                         Permissions                            //
    //----------------------------------------------------------------//
    // All bitfields to name
    client.bitfieldToName = function (bitfield) {
        const permissions = new Discord.PermissionsBitField(bitfield);
        return permissions.toArray();
    }
    const permissionFlags = (flags) => Array.isArray(flags) ? flags : [flags].filter(Boolean);
    const memberPermissions = (interaction) =>
        interaction?.memberPermissions ?? interaction?.member?.permissions ?? null;
    const botPermissions = (interaction) =>
        interaction?.guild?.members?.me?.permissions ?? null;

    client.checkPerms = async function ({ flags = [] } = {}, interaction) {
        for (const flag of permissionFlags(flags)) {
            if (!memberPermissions(interaction)?.has(flag)) {
                await client.errMissingPerms({
                    perms: client.bitfieldToName(flag),
                    type: "editreply",
                }, interaction);
                return false;
            }
            if (!botPermissions(interaction)?.has(flag)) {
                await client.errNoPerms({
                    perms: client.bitfieldToName(flag),
                    type: "editreply",
                }, interaction);
                return false;
            }
        }
        return true;
    };

    client.checkBotPerms = async function ({ flags = [] } = {}, interaction) {
        for (const flag of permissionFlags(flags)) {
            if (!botPermissions(interaction)?.has(flag)) {
                await client.errNoPerms({
                    perms: client.bitfieldToName(flag),
                    type: "editreply",
                }, interaction);
                return false;
            }
        }
        return true;
    };

    client.checkUserPerms = async function ({ flags = [] } = {}, interaction) {
        for (const flag of permissionFlags(flags)) {
            if (!memberPermissions(interaction)?.has(flag)) {
                await client.errMissingPerms({
                    perms: client.bitfieldToName(flag),
                    type: "editreply",
                }, interaction);
                return false;
            }
        }
        return true;
    }

    client.getChannel = function (channel, message) {
        return message.mentions.channels.first() || message.guild.channels.cache.get(channel) || message.guild.channels.cache.find(c => c.name == channel);
    }

    client.removeMentions = function (str) {
        return str.replaceAll('@', '@\u200b');
    }

    client.loadSubcommands = async function (client, interaction, args) {
        const commandName = interaction?.commandName;
        const subcommand = interaction?.options?.getSubcommand?.(false);
        const guildId = interaction?.guildId ?? interaction?.guild?.id ?? null;

        if (!commandName || !subcommand) {
            const error = new Error("A command handler was called without a command name or subcommand.");
            client.emit("errorCreate", error, commandName || "unknown", interaction);
            return;
        }

        if (!guildId) {
            const { isPersonalCommandAllowed } = require("../../config/personalCommands");
            if (!isPersonalCommandAllowed(commandName, subcommand)) {
                return client.errNormal({
                    error: "This command requires a server. Run it in a server where Strangle is installed.",
                    type: interaction.deferred || interaction.replied ? "editreply" : "reply",
                }, interaction);
            }
        }

        let useBeta = false;
        if (guildId) {
            try {
                const settings = await Functions.findOne({ Guild: guildId }).lean().exec();
                useBeta = settings?.Beta === true;
            } catch (error) {
                client.emit("errorCreate", error, commandName, interaction);
                return;
            }
        }

        const normalPath = path.join(process.cwd(), "src", "commands", commandName, `${subcommand}.js`);
        const betaPath = path.join(process.cwd(), "src", "commands", commandName, `${subcommand}-beta.js`);
        const handlerPath = useBeta && fs.existsSync(betaPath) ? betaPath : normalPath;

        try {
            if (!fs.existsSync(handlerPath)) {
                throw new Error(`No handler exists for /${commandName} ${subcommand}.`);
            }
            const handler = require(handlerPath);
            if (typeof handler !== "function") {
                throw new TypeError(`The handler for /${commandName} ${subcommand} does not export a function.`);
            }
            return await handler(client, interaction, args);
        } catch (error) {
            client.emit("errorCreate", error, commandName, interaction);
        }
    };

    client.checkVoice = async function (guild, channel) {
        const data = await VoiceSchema.findOne({ Guild: guild.id, Channel: channel.id });
        if (data) {
            return true;
        }
        else {
            return false;
        }
    }

    client.generateEmbed = async function (start, end, lb, title, interaction) {
        const current = lb.slice(start, end + 10);
        const result = current.join("\n");

        let embed = client.templateEmbed()
            .setTitle(`${title}`)
            .setDescription(`${result.toString()}`)

        if (interaction?.guildId) {
            const functiondata = await Functions.findOne({ Guild: interaction.guildId }).lean();
            if (functiondata?.Color) embed.setColor(functiondata.Color);
        }

        return embed;
    }

    client.createLeaderboard = async function (title, lb, interaction) {
        interaction.editReply({ embeds: [await client.generateEmbed(0, 0, lb, title, interaction)], withResponse: true }).then(async msg => {
            if (lb.length <= 10) return;

            let button1 = new Discord.ButtonBuilder()
                .setCustomId('back_button')
                .setEmoji('⬅️')
                .setStyle(Discord.ButtonStyle.Primary)
                .setDisabled(true);

            let button2 = new Discord.ButtonBuilder()
                .setCustomId('forward_button')
                .setEmoji('➡️')
                .setStyle(Discord.ButtonStyle.Primary);

            let row = new Discord.ActionRowBuilder()
                .addComponents(button1, button2);

            msg.edit({ embeds: [await client.generateEmbed(0, 0, lb, title, interaction)], components: [row] })

            let currentIndex = 0;
            const collector = interaction.channel.createMessageComponentCollector({ componentType: Discord.ComponentType.Button, time: 60000 });

            collector.on('collect', async (btn) => {
                if (btn.user.id == interaction.user.id && btn.message.id == msg.id) {
                    btn.customId === "back_button" ? currentIndex -= 10 : currentIndex += 10;

                    let btn1 = new Discord.ButtonBuilder()
                        .setCustomId('back_button')
                        .setEmoji('⬅️')
                        .setStyle(Discord.ButtonStyle.Primary)
                        .setDisabled(true);

                    let btn2 = new Discord.ButtonBuilder()
                        .setCustomId('forward_button')
                        .setEmoji('➡️')
                        .setStyle(Discord.ButtonStyle.Primary)
                        .setDisabled(true);

                    if (currentIndex !== 0) btn1.setDisabled(false);
                    if (currentIndex + 10 < lb.length) btn2.setDisabled(false);

                    let row2 = new Discord.ActionRowBuilder()
                        .addComponents(btn1, btn2);

                    msg.edit({ embeds: [await client.generateEmbed(currentIndex, currentIndex, lb, title, interaction)], components: [row2] });
                    btn.deferUpdate();
                }
            })

            collector.on('end', async (btn) => {
                let btn1Disable = new Discord.ButtonBuilder()
                    .setCustomId('back_button')
                    .setEmoji('⬅️')
                    .setStyle(Discord.ButtonStyle.Primary)
                    .setDisabled(true);

                let btn2Disable = new Discord.ButtonBuilder()
                    .setCustomId('forward_button')
                    .setEmoji('➡️')
                    .setStyle(Discord.ButtonStyle.Primary)
                    .setDisabled(true);

                let rowDisable = new Discord.ActionRowBuilder()
                    .addComponents(btn1Disable, btn2Disable);

                msg.edit({ embeds: [await client.generateEmbed(currentIndex, currentIndex, lb, title, interaction)], components: [rowDisable] });
            })
        })
    }

    client.generateActivity = function (id, name, channel, interaction) {
        fetch(`https://discord.com/api/v10/channels/${channel.id}/invites`, {
            method: "POST",
            body: JSON.stringify({
                max_age: 86400,
                max_uses: 0,
                target_application_id: id,
                target_type: 2,
                temporary: false,
                validate: null
            }),
            headers: {
                "Authorization": `Bot ${client.token}`,
                "Content-Type": "application/json"
            }
        }).then(res => res.json())
            .then(invite => {
                if (invite.error || !invite.code) return client.errNormal({ 
                    error: `Could not start **${name}**!`, 
                    type: 'editreply'
                }, interaction);

                const row = new Discord.ActionRowBuilder()
                    .addComponents(
                        new Discord.ButtonBuilder()
                            .setLabel("Start activity")
                            .setURL(`https://discord.gg/${invite.code}`)
                            .setStyle(Discord.ButtonStyle.Link),
                    );

                client.embed({
                    title: `${client.emotes.normal.tv} Activities`,
                    desc: `Click on the **button** to start **${name}** in **${channel.name}**`,
                    components: [row],
                    type: 'editreply'
                }, interaction)
            })
            .catch(e => {
                console.log(e)
                client.errNormal({
                    error: `Could not start **${name}**!`,
                    type: 'editreply'
                }, interaction);
            })
    }
}

 
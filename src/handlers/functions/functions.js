const Discord = require('discord.js');
const fetch = require("node-fetch");
const fs = require("fs");
const path = require("path");

const Functions = require("../../database/models/functions");
const VoiceSchema = require("../../database/models/voiceChannels");
const { isPersonalPermissionContext } = require("../../config/personalCommands");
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
    const botPermissions = (interaction) => {
        const me = interaction?.guild?.members?.me;
        if (!me) return null;

        // Channel overwrites matter for message and channel-management actions.
        // Fall back to guild permissions for interactions without a channel.
        return interaction?.channel?.permissionsFor?.(me) ?? me.permissions ?? null;
    };

    client.checkPerms = async function ({ flags = [] } = {}, interaction) {
        // A DM has no guild member or bot permission bitfields. For the small
        // allowlist of DM-safe personal commands, skip guild-only checks.
        if (isPersonalPermissionContext(interaction)) return true;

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
        if (isPersonalPermissionContext(interaction)) return true;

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
        if (isPersonalPermissionContext(interaction)) return true;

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
        const entries = Array.isArray(lb) ? lb : [];
        const current = entries.slice(start, end + 10);
        const description = current.map((entry) => String(entry)).join("\n").slice(0, 4000);

        const embed = client.templateEmbed()
            .setTitle(String(title || "Leaderboard").slice(0, 256))
            .setDescription(description || "No entries are available.");

        if (interaction?.guildId) {
            const functiondata = await Functions.findOne({ Guild: interaction.guildId }).lean();
            if (functiondata?.Color) embed.setColor(functiondata.Color);
        }

        return embed;
    };

    client.createLeaderboard = async function (title, lb, interaction) {
        const entries = Array.isArray(lb) ? lb : [];
        const pageSize = 10;
        const lastPage = Math.max(0, Math.ceil(entries.length / pageSize) - 1);
        let currentPage = 0;

        const makeRow = (page, disabled = false) => {
            const back = new Discord.ButtonBuilder()
                .setCustomId("back_button")
                .setLabel("Previous")
                .setStyle(Discord.ButtonStyle.Secondary)
                .setDisabled(disabled || page <= 0);
            const forward = new Discord.ButtonBuilder()
                .setCustomId("forward_button")
                .setLabel("Next")
                .setStyle(Discord.ButtonStyle.Secondary)
                .setDisabled(disabled || page >= lastPage);
            return new Discord.ActionRowBuilder().addComponents(back, forward);
        };

        const render = async (page) => {
            const start = page * pageSize;
            const embed = await client.generateEmbed(start, start, entries, title, interaction);
            embed.setFooter({
                text: `Page ${page + 1} of ${lastPage + 1} · STRANGLE`,
                iconURL: client.user?.displayAvatarURL({ size: 128 }),
            });
            return embed;
        };

        const message = await interaction.editReply({
            embeds: [await render(currentPage)],
            components: entries.length > pageSize ? [makeRow(currentPage)] : [],
        });

        if (entries.length <= pageSize || typeof message?.createMessageComponentCollector !== "function") {
            return message;
        }

        let updating = false;
        const collector = message.createMessageComponentCollector({
            componentType: Discord.ComponentType.Button,
            time: 60_000,
            filter: (button) => ["back_button", "forward_button"].includes(button.customId),
        });

        collector.on("collect", async (button) => {
            if (button.user.id !== interaction.user.id) {
                return button.reply({
                    content: "Only the person who opened this leaderboard can change its page.",
                    flags: Discord.MessageFlags.Ephemeral,
                }).catch(() => null);
            }

            if (updating) {
                return button.deferUpdate().catch(() => null);
            }

            updating = true;
            try {
                currentPage = button.customId === "back_button"
                    ? Math.max(0, currentPage - 1)
                    : Math.min(lastPage, currentPage + 1);

                await button.update({
                    embeds: [await render(currentPage)],
                    components: [makeRow(currentPage)],
                });
            } catch (error) {
                client.emit("errorCreate", error, "leaderboard-pagination", interaction);
                if (!button.replied && !button.deferred) {
                    await button.reply({
                        content: "I couldn't update that leaderboard. Please try again.",
                        flags: Discord.MessageFlags.Ephemeral,
                    }).catch(() => null);
                }
            } finally {
                updating = false;
            }
        });

        collector.on("end", () => {
            void message.edit({ components: [makeRow(currentPage, true)] }).catch(() => null);
        });

        return message;
    };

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

 
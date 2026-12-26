const Discord = require('discord.js');

module.exports = async (client) => {
    const fields = [
        {
            name: `📺 Activities`,
            value: `\`/activities\``,
            inline: true
        },
        {
            name: `🚫 AFK`,
            value: `\`/afk help\``,
            inline: true
        },
        {
            name: `📣 Announcement`,
            value: `\`/announcement help\``,
            inline: true
        },
        {
            name: `👮‍♂️ Auto mod`,
            value: `\`/automod help\``,
            inline: true
        },
        {
            name: `⚙️ Auto setup`,
            value: `\`/autosetup help\``,
            inline: true
        },
        {
            name: `🎂 Birthday`,
            value: `\`/birthdays help\``,
            inline: true
        },
        {
            name: `🤖 Strangle`,
            value: `\`/bot help\``,
            inline: true
        },
        {
            name: `🎰 Casino`,
            value: `\`/casino help\``,
            inline: true
        },
        {
            name: `⚙ Configuration`,
            value: `\`/config help\``,
            inline: true
        },
        {
            name: `💻 Custom commands`,
            value: `\`/custom-commands help\``,
            inline: true
        },
        {
            name: `💳 Dcredits`,
            value: `\`/dcredits help\``,
            inline: true
        },
        {
            name: `💰 Economy`,
            value: `\`/economy help\``,
            inline: true
        },
        {
            name: `👪 Family`,
            value: `\`/family help\``,
            inline: true
        },
        {
            name: `😂 Fun`,
            value: `\`/fun help\``,
            inline: true
        },
        {
            name: `🎮 Games`,
            value: `\`/games help\``,
            inline: true
        },
        {
            name: `🥳 Giveaway`,
            value: `\`/giveaway help\``,
            inline: true
        },
        {
            name: `⚙️ Guild settings`,
            value: `\`/guild help\``,
            inline: true
        },
        {
            name: `🖼 Images`,
            value: `\`/images help\``,
            inline: true
        },
        {
            name: `📨 Invites`,
            value: `\`/invites help\``,
            inline: true
        },
        {
            name: `🆙 Leveling`,
            value: `\`/levels help\``,
            inline: true
        },
        {
            name: `💬 Messages`,
            value: `\`/messages help\``,
            inline: true
        },
        {
            name: `👔 Moderation`,
            value: `\`/moderation help\``,
            inline: true
        },
        {
            name: `🎶 Music`,
            value: `\`/music help\``,
            inline: true
        },
        {
            name: `📓 Notepad`,
            value: `\`/notepad help\``,
            inline: true
        },
        {
            name: `👤 Profile`,
            value: `\`/profile help\``,
            inline: true
        },
        {
            name: `📻 Radio`,
            value: `\`/radio help\``,
            inline: true
        },
        {
            name: `😛 Reaction roles`,
            value: `\`/reactionroles help\``,
            inline: true
        },
        {
            name: `🔍 Search`,
            value: `\`/search help\``,
            inline: true
        },
        {
            name: `📊 Server stats`,
            value: `\`/serverstats help\``,
            inline: true
        },
        {
            name: `⚙️ Setup`,
            value: `\`/setup help\``,
            inline: true
        },
        {
            name: `🎛 Soundboard`,
            value: `\`/soundboard help\``,
            inline: true
        },
        {
            name: `🗨️ Sticky messages`,
            value: `\`/stickymessages help\``,
            inline: true
        },
        {
            name: `💡 Suggestions`,
            value: `\`/sugestions help\``,
            inline: true
        },
        {
            name: `🤝 Thanks`,
            value: `\`/thanks help\``,
            inline: true
        },
        {
            name: `🎫 Tickets`,
            value: `\`/tickets help\``,
            inline: true
        },
        {
            name: `⚒️ Tools`,
            value: `\`/tools help\``,
            inline: true
        },
        {
            name: `🔊 Voice`,
            value: `\`/voice help\``,
            inline: true
        },
    ];

    client.on(Discord.Events.InteractionCreate, async (interaction) => {
        if (!interaction.isStringSelectMenu()) return;

        if (interaction.customId == "Bot-helppanel") {
            if (interaction.values == "commands-Bothelp") {
                interaction.deferUpdate();
                let page = 1;

                const row = new Discord.ActionRowBuilder()
                    .addComponents(
                        new Discord.ButtonBuilder()
                            .setCustomId('helpPrev')
                            .setEmoji('⬅️')
                            .setStyle(Discord.ButtonStyle.Secondary),

                        new Discord.ButtonBuilder()
                            .setCustomId('helpNext')
                            .setEmoji('➡️')
                            .setStyle(Discord.ButtonStyle.Secondary),

                        new Discord.ButtonBuilder()
                            .setLabel("Invite")
                            .setURL(client.config.discord.botInvite)
                            .setStyle(Discord.ButtonStyle.Link),
                    );

                const row2 = new Discord.ActionRowBuilder()
                    .addComponents(
                        new Discord.StringSelectMenuBuilder()
                            .setCustomId('Bot-helppanel')
                            .setPlaceholder('Choose an option')
                            .addOptions([
                                {
                                    label: `Commands`,
                                    description: `Browse every Strangle command category`,
                                    emoji: "💻",
                                    value: "commands-Bothelp",
                                },
                                {
                                    label: `Invite`,
                                    description: `Add Strangle to your Discord server`,
                                    emoji: "📨",
                                    value: "invite-Bothelp",
                                },
                                {
                                    label: `Changelogs`,
                                    description: `See what is new with Strangle`,
                                    emoji: "📃",
                                    value: "changelogs-Bothelp",
                                },
                            ]),
                    );

                client.embed({
                    title: `STRANGLE  •  COMMAND DIRECTORY`,
                    desc: `Explore the Strangle toolkit. Select a category command to view its available actions.`,
                    fields: fields.slice(0, 24),
                    components: [row2, row],
                    type: 'edit'
                }, interaction.message).then(msg => {
                    const filter = i => i.user.id === interaction.user.id;

                    const collector = interaction.channel.createMessageComponentCollector({ filter, time: 100000 });

                    collector.on('collect', async i => {
                        if (i.customId == "helpNext") {
                            if (page == 1) {
                                client.embed({
                                    title: `Strangle Commands`,
                                    desc: `Every command category. Run the one shown to see its commands.`,
                                    fields: fields.slice(25, 49),
                                    components: [row2, row],
                                    type: 'update'
                                }, i)
                                page += 1;
                            }
                        }

                        else if (i.customId == "helpPrev") {
                            if (page == 2) {
                                client.embed({
                                    title: `Strangle Commands`,
                                    desc: `Every command category. Run the one shown to see its commands.`,
                                    fields: fields.slice(0, 24),
                                    components: [row2, row],
                                    type: 'update'
                                }, i)
                                page -= 1;
                            }
                        }
                    });
                })
            }
        }
    });
}

 
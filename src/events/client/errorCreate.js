const Discord = require('discord.js');
const generator = require('generate-password');

module.exports = (client, err, command, interaction) => {
    console.log(err);
    const password = generator.generate({
        length: 10,
        numbers: true
    });

    const errorlog = new Discord.WebhookClient({
        id: client.webhooks.errorLogs.id,
        token: client.webhooks.errorLogs.token,
    });

    let embed = new Discord.EmbedBuilder()
        .setTitle(`🚨 ${password}`)
        .addFields(
            { name: "✅ Guild", value: `${interaction.guild.name} (${interaction.guild.id})`},
            { name: `💻 Command`, value: `${command}`},
            { name: `💬 Error`, value: `\`\`\`${err}\`\`\``},
            { name: `📃 Stack error`, value: `\`\`\`${err.stack.substr(0, 1018)}\`\`\``},
        )
        .setColor(client.config.colors.normal)
    errorlog.send({
        username: `Strangle errors`,
        embeds: [embed],

    }).catch(error => { console.log(error) })

    client.embed({
        title: `${client.emotes.normal.error} Error`,
        desc: `There was an error executing this command`,
        color: client.config.colors.error,
        fields: [
            {
                name: `Error code`,
                value: `\`${password}\``,
                inline: true,
            },
            {
                name: `What now?`,
                value: `Try again. If it keeps happening, report it with \`/report bug\``,
                inline: true,
            }
        ],
        type: 'editreply'
    }, interaction).catch(() => {
        client.embed({
            title: `${client.emotes.normal.error} Error`,
            desc: `There was an error executing this command`,
            color: client.config.colors.error,
            fields: [
                {
                    name: `Error code`,
                    value: `\`${password}\``,
                    inline: true,
                },
                {
                    name: `What now?`,
                    value: `Try again. If it keeps happening, report it with \`/report bug\``,
                    inline: true,
                }
            ],
                type: 'editreply'
        }, interaction)
    })
};
const Discord = require('discord.js');

module.exports = (client) => {
    client.generateSelect = async function (id, labels) {
        if (!Array.isArray(labels) || labels.length === 0) return [];

        // Discord allows up to five action rows per message and one select menu per row.
        // Each string select menu can contain up to 25 options.
        const rows = [];
        const chunks = [];

        for (let index = 0; index < labels.length; index += 25) {
            chunks.push(labels.slice(index, index + 25));
        }

        for (let index = 0; index < Math.min(chunks.length, 5); index++) {
            const menu = new Discord.StringSelectMenuBuilder()
                .setCustomId(`${id}-${index + 1}`)
                .setPlaceholder('STRANGLE  •  Select an option')
                .addOptions(chunks[index]);

            rows.push(new Discord.ActionRowBuilder().addComponents(menu));
        }

        return rows;
    };
};

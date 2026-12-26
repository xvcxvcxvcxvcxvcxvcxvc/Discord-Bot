const Discord = require("discord.js");

module.exports = (client) => {
    client.buttonReactions = async function (id, reactions) {
        if (!Array.isArray(reactions) || reactions.length === 0) return [];

        // Discord supports at most five action rows with five buttons each.
        // Keep the helper predictable and never build an invalid component payload.
        const buttons = reactions.slice(0, 25).map((emoji) =>
            new Discord.ButtonBuilder()
                .setStyle(Discord.ButtonStyle.Secondary)
                .setEmoji(String(emoji))
                .setCustomId(`reaction_button-${emoji}`)
        );

        const rows = [];
        for (let index = 0; index < buttons.length; index += 5) {
            rows.push(
                new Discord.ActionRowBuilder().addComponents(
                    buttons.slice(index, index + 5)
                )
            );
        }

        return rows;
    };
};

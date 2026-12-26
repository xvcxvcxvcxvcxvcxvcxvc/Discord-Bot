const Discord = require("discord.js");
const generator = require("generate-password");

module.exports = async (client, err, command, interaction) => {
    console.error("[STRANGLE COMMAND ERROR]", {
        command,
        guildId: interaction?.guildId ?? null,
        userId: interaction?.user?.id ?? null,
        error: err,
    });

    const errorCode = generator.generate({
        length: 10,
        numbers: true,
    });

    const errorText = String(err?.message ?? err ?? "Unknown error")
        .replace(/`/g, "'")
        .slice(0, 1000);
    const stackText = String(err?.stack ?? "No stack trace available")
        .replace(/`/g, "'")
        .slice(0, 1000);

    // Error reporting must never throw because a webhook is not configured.
    const webhook = client.webhooks?.errorLogs;
    if (webhook?.id && webhook?.token) {
        try {
            const errorlog = new Discord.WebhookClient({
                id: webhook.id,
                token: webhook.token,
            });

            const logEmbed = new Discord.EmbedBuilder()
                .setTitle(`STRANGLE • ERROR ${errorCode}`)
                .setColor(client.config.colors.error)
                .addFields(
                    {
                        name: "Server",
                        value: interaction?.guild
                            ? `${interaction.guild.name} (${interaction.guild.id})`
                            : "Direct message / unavailable",
                        inline: false,
                    },
                    {
                        name: "Command",
                        value: String(command || "Unknown").slice(0, 250),
                        inline: true,
                    },
                    {
                        name: "User",
                        value: interaction?.user
                            ? `${interaction.user.tag} (${interaction.user.id})`
                            : "Unavailable",
                        inline: true,
                    },
                    { name: "Error", value: errorText, inline: false },
                    { name: "Stack trace", value: stackText, inline: false },
                )
                .setTimestamp();

            await errorlog.send({
                username: "Strangle Error Monitor",
                embeds: [logEmbed],
            });
        } catch (webhookError) {
            console.error("[STRANGLE ERROR LOGGING FAILED]", webhookError);
        }
    }

    if (!interaction?.isRepliable?.()) return;

    const userEmbed = new Discord.EmbedBuilder()
        .setTitle("STRANGLE • SOMETHING WENT WRONG")
        .setDescription("That command could not be completed. Check the relevant channel or moderation log before retrying.")
        .setColor(client.config.colors.error)
        .addFields(
            {
                name: "Error reference",
                value: `\`${errorCode}\``,
                inline: true,
            },
            {
                name: "Next step",
                value: "Try again. If it keeps happening, send this reference to support.",
                inline: true,
            },
        )
        .setFooter({ text: "STRANGLE • COMMUNITY MANAGEMENT" })
        .setTimestamp();

    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({ embeds: [userEmbed], components: [] });
        } else {
            await interaction.reply({
                embeds: [userEmbed],
                flags: Discord.MessageFlags.Ephemeral,
            });
        }
    } catch (replyError) {
        console.error("[STRANGLE ERROR RESPONSE FAILED]", replyError);
    }
};

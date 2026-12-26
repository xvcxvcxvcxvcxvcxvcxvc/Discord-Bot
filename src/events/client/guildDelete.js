const Discord = require("discord.js");
const createWebhook = require("../../utils/webhook");

const schemaFiles = [
    "afk", "customCommandAdvanced", "birthday", "blacklist", "channelList",
    "chatbot-channel", "count", "countChannel", "customCommand", "economy",
    "economyTimeout", "family", "functions", "guessNumber", "guessWord",
    "levelChannels", "levelRewards", "logChannels", "messages", "music",
    "notes", "privatechannels", "reactionRoles", "reviewChannels", "stats",
    "suggestionChannels", "ticketChannels", "ticketMessage", "tickets",
    "verify", "voice", "voiceChannels", "warnings", "wordsnake",
    "messageRewards", "dmMessages", "dmContacts", "dmOptIns", "securityConfig",
];
const schemas = schemaFiles.map((file) => require(`../../database/models/${file}`));

module.exports = async (client, guild) => {
    if (!guild?.id) return;

    try {
        const [counts] = await Promise.all([
            client.shard.broadcastEval((shardClient) => shardClient.guilds.cache.size),
        ]);
        const totalGuilds = counts.reduce((total, count) => total + count, 0);
        const embed = new Discord.EmbedBuilder()
            .setTitle("Strangle removed from a server")
            .addFields(
                { name: "Total servers", value: String(totalGuilds), inline: true },
                { name: "Server", value: `${guild.name || "Unknown"} (${guild.id})`, inline: false },
                { name: "Members", value: String(guild.memberCount || 0), inline: true },
                { name: "Owner ID", value: String(guild.ownerId || "Unknown"), inline: true },
            )
            .setColor(client.config.colors.normal)
            .setTimestamp();

        await createWebhook(client.webhooks.serverLogs2).send({
            username: "Strangle Logs",
            embeds: [embed],
        }).catch((error) => console.warn("[STRANGLE LOGGING] Server removal webhook unavailable:", error));
    } catch (error) {
        console.error("[STRANGLE] Server removal reporting failed:", error);
    }

    for (const schema of schemas) {
        try {
            await schema.deleteMany({ Guild: guild.id });
        } catch (error) {
            console.error(`[STRANGLE] Could not clear ${schema.modelName} data for removed guild ${guild.id}:`, error);
        }
    }
};

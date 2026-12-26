const Discord = require("discord.js");
const createWebhook = require("../../utils/webhook");
const Functions = require("../../database/models/functions");

module.exports = async (client, guild) => {
    if (!guild) return;

    try {
        await Functions.updateOne(
            { Guild: guild.id },
            { $setOnInsert: { Prefix: client.config.discord.prefix } },
            { upsert: true },
        );
    } catch (error) {
        console.error("[STRANGLE] Could not initialize new server settings:", error);
    }

    try {
        const results = await Promise.all([
            client.shard.broadcastEval((shardClient) => shardClient.guilds.cache.size),
        ]);
        const totalGuilds = results[0].reduce((total, count) => total + count, 0);
        const embed = new Discord.EmbedBuilder()
            .setTitle("Strangle joined a server")
            .addFields(
                { name: "Total servers", value: String(totalGuilds), inline: true },
                { name: "Server", value: `${guild.name} (${guild.id})`, inline: false },
                { name: "Members", value: String(guild.memberCount), inline: true },
                { name: "Owner", value: `<@${guild.ownerId}> (${guild.ownerId})`, inline: true },
            )
            .setColor(client.config.colors.normal)
            .setTimestamp();

        await createWebhook(client.webhooks.serverLogs).send({
            username: "Strangle Logs",
            embeds: [embed],
        }).catch((error) => console.warn("[STRANGLE LOGGING] Server join webhook unavailable:", error));
    } catch (error) {
        console.error("[STRANGLE] Server join reporting failed:", error);
    }

    try {
        const defaultChannel = guild.channels.cache.find((channel) =>
            channel.type === Discord.ChannelType.GuildText &&
            channel.permissionsFor(guild.members.me)?.has([
                Discord.PermissionFlagsBits.ViewChannel,
                Discord.PermissionFlagsBits.SendMessages,
                Discord.PermissionFlagsBits.EmbedLinks,
            ]),
        );
        if (!defaultChannel) return;

        const row = new Discord.ActionRowBuilder().addComponents(
            new Discord.ButtonBuilder()
                .setLabel("Invite")
                .setURL(client.config.discord.botInvite)
                .setStyle(Discord.ButtonStyle.Link),
        );
        await client.embed({
            title: "Thanks for adding Strangle",
            desc: "Moderation, music, economy, games, tickets and more.",
            fields: [
                { name: "Get started", value: "`/help` or `.help` shows available commands." },
                { name: "Set up your server", value: "`/setup help` shows setup options. Use `/setup logs` to choose a log channel." },
            ],
            components: [row],
        }, defaultChannel);
    } catch (error) {
        console.error("[STRANGLE] Welcome message failed:", error);
    }
};

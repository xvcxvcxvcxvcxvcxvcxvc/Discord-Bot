const Schema = require("../../database/models/logChannels");
const Discord = require("discord.js");
const createWebhook = require("../../utils/webhook");

module.exports = async (client) => {
    const commandLogs = createWebhook(client.webhooks?.commandLogs);

    client.logCommand = async function ({ command, user, guild, channel, source }) {
        try {
            if (!commandLogs || !user) return;
            const embed = new Discord.EmbedBuilder()
                .setTitle("Command used")
                .addFields(
                    { name: "Command", value: String(command || "Unknown").slice(0, 250), inline: true },
                    { name: "Source", value: String(source || "Unknown"), inline: true },
                    { name: "User", value: `${user.tag || user.username || "Unknown"} (${user.id})`.slice(0, 1024), inline: false },
                    { name: "Server", value: guild ? `${guild.name} (${guild.id})`.slice(0, 1024) : "Direct message", inline: false },
                    { name: "Channel", value: channel?.id ? `#${channel.name || "channel"} (${channel.id})`.slice(0, 1024) : "Unavailable", inline: false },
                )
                .setColor(client.config.colors.normal)
                .setTimestamp();

            await commandLogs.send({ username: "Strangle Command Logs", embeds: [embed] });
        } catch (error) {
            console.error("[STRANGLE LOGGING] Command usage log failed:", error);
        }
    };

    // Resolve the configured server log channel from cache or API. A stale or
    // inaccessible channel should disable logging for that server, not crash events.
    client.getLogs = async function (guildId) {
        if (!guildId) return null;
        try {
            const data = await Schema.findOne({ Guild: guildId }).lean();
            if (!data?.Channel) return null;

            const channel = client.channels.cache.get(data.Channel)
                || await client.channels.fetch(data.Channel).catch(() => null);

            if (!channel || channel.guildId !== guildId || !channel.isTextBased?.() || !channel.send) {
                return null;
            }
            return channel;
        } catch (error) {
            console.error("[STRANGLE LOGGING] Could not resolve server log channel:", error);
            return null;
        }
    };

    client.on(Discord.Events.GuildMemberUpdate, (oldMember, newMember) => {
        if (!oldMember.premiumSince && newMember.premiumSince) {
            client.emit("guildMemberBoost", newMember);
        }
        if (oldMember.premiumSince && !newMember.premiumSince) {
            client.emit("guildMemberUnboost", newMember);
        }
    });

    client.on(Discord.Events.GuildUpdate, (oldGuild, newGuild) => {
        if (oldGuild.premiumTier < newGuild.premiumTier) {
            client.emit("guildBoostLevelUp", newGuild, oldGuild.premiumTier, newGuild.premiumTier);
        }
        if (oldGuild.premiumTier > newGuild.premiumTier) {
            client.emit("guildBoostLevelDown", newGuild, oldGuild.premiumTier, newGuild.premiumTier);
        }
        if (!oldGuild.banner && newGuild.banner) {
            client.emit("guildBannerAdd", newGuild, newGuild.bannerURL({ size: 1024 }));
        }
        if (!oldGuild.afkChannel && newGuild.afkChannel) {
            client.emit("guildAfkChannelAdd", newGuild, newGuild.afkChannel);
        }
        if (!oldGuild.vanityURLCode && newGuild.vanityURLCode) {
            client.emit("guildVanityURLAdd", newGuild, newGuild.vanityURLCode);
        }
        if (oldGuild.vanityURLCode && !newGuild.vanityURLCode) {
            client.emit("guildVanityURLRemove", newGuild, oldGuild.vanityURLCode);
        }
        if (oldGuild.vanityURLCode !== newGuild.vanityURLCode) {
            client.emit("guildVanityURLUpdate", newGuild, oldGuild.vanityURLCode, newGuild.vanityURLCode);
        }
    });

    client.on(Discord.Events.GuildRoleUpdate, (oldRole, newRole) => {
        if (oldRole.rawPosition !== newRole.rawPosition) {
            client.emit("rolePositionUpdate", newRole, oldRole.rawPosition, newRole.rawPosition);
        }
        if (oldRole.permissions.bitfield !== newRole.permissions.bitfield) {
            client.emit("rolePermissionsUpdate", newRole, oldRole.permissions.bitfield, newRole.permissions.bitfield);
        }
        if (oldRole.color !== newRole.color) {
            client.emit("roleColorUpdate", newRole, oldRole.color, newRole.color);
        }
        if (oldRole.name !== newRole.name) {
            client.emit("roleNameUpdate", newRole, oldRole.name, newRole.name);
        }
    });

    client.on(Discord.Events.ChannelUpdate, (oldChannel, newChannel) => {
        if (oldChannel.type === Discord.ChannelType.GuildText && oldChannel.topic !== newChannel.topic) {
            client.emit("channelTopicUpdate", newChannel, oldChannel.topic, newChannel.topic);
        }
        if (oldChannel.name !== newChannel.name) {
            client.emit("channelNameUpdate", newChannel, oldChannel.name, newChannel.name);
        }
    });
};

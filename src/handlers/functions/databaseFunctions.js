module.exports = (client) => {
    client.createChannelSetup = async function (Schema, channel, interaction) {
        if (!Schema || !channel || !interaction?.guildId || channel.guildId !== interaction.guildId) {
            return client.errNormal({ error: "Choose a valid channel from this server.", type: "editreply" }, interaction);
        }

        try {
            await Schema.findOneAndUpdate(
                { Guild: interaction.guildId },
                { $set: { Channel: channel.id } },
                { upsert: true, new: true, setDefaultsOnInsert: true },
            );

            return client.succNormal({
                text: "Channel has been set up successfully!",
                fields: [{ name: "📘 Channel", value: `${channel} (${channel.id})` }],
                type: "editreply",
            }, interaction);
        } catch (error) {
            console.error("[STRANGLE SETUP] Could not save channel configuration:", error);
            return client.errNormal({ error: "I couldn't save that channel configuration. Please try again.", type: "editreply" }, interaction);
        }
    };

    client.createRoleSetup = async function (Schema, role, interaction) {
        if (!Schema || !role || !interaction?.guildId || role.guild.id !== interaction.guildId) {
            return client.errNormal({ error: "Choose a valid role from this server.", type: "editreply" }, interaction);
        }

        try {
            await Schema.findOneAndUpdate(
                { Guild: interaction.guildId },
                { $set: { Role: role.id } },
                { upsert: true, new: true, setDefaultsOnInsert: true },
            );

            return client.succNormal({
                text: "Role has been set up successfully!",
                fields: [{ name: "📘 Role", value: `${role} (${role.id})` }],
                type: "editreply",
            }, interaction);
        } catch (error) {
            console.error("[STRANGLE SETUP] Could not save role configuration:", error);
            return client.errNormal({ error: "I couldn't save that role configuration. Please try again.", type: "editreply" }, interaction);
        }
    };
};

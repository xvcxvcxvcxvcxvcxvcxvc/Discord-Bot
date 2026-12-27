const roleSchema = require("../../database/models/joinRole");

module.exports = async (client, member) => {
    try {
        const logsChannel = await client.getLogs(member.guild.id, "members");
        if (logsChannel) {
            await client.embed({
                title: "Member joined",
                desc: `<@${member.id}> joined the server.`,
                fields: [
                    { name: "User", value: `${member.user.tag || member.user.username} (${member.id})`, inline: true },
                    { name: "Account created", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`, inline: true },
                    { name: "Member count", value: String(member.guild.memberCount), inline: true },
                ],
            }, logsChannel);
        }
    } catch (error) {
        console.error("[STRANGLE LOGGING] Member join log failed:", error);
    }

    try {
        const data = await roleSchema.findOne({ Guild: member.guild.id }).lean();
        if (!data?.Role) return;
        const role = await member.guild.roles.fetch(data.Role);
        if (!role) {
            console.warn(`[STRANGLE] Join role ${data.Role} is missing in guild ${member.guild.id}.`);
            return;
        }
        await member.roles.add(role, "Configured Strangle automatic join role");
    } catch (error) {
        console.error("[STRANGLE] Could not assign automatic join role:", error);
    }
};

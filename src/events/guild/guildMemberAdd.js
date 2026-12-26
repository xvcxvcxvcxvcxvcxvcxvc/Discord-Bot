const roleSchema = require("../../database/models/joinRole");

module.exports = async (client, member) => {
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

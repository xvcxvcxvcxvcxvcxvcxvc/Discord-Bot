const discord = require('discord.js');
const { handleDestructiveEvent } = require('../../utils/antiNuke');
const { AuditLogEvent } = require('discord.js');

module.exports = async (client, role) => {
    await handleDestructiveEvent(client, role.guild, role, AuditLogEvent.RoleDelete, "Role deletions");
    const logsChannel = await client.getLogs(role.guild.id);
    if (!logsChannel) return;

    client.embed({
        title: `🧻 Role deleted`,
        desc: `A role has been deleted`,
        fields: [
            {
                name: `> Role`,
                value: `- ${role}`
            },
            {
                name: `> Name`,
                value: `- ${role.name}`
            },
            {
                name: `> ID`,
                value: `- ${role.id}`
            },
            {
                name: `> Color`,
                value: `${role.hexColor}`
            },
            {
                name: `> Position`,
                value: `${role.position}`
            },
            {
                name: `> Timestamp`,
                value: `- <t:${Math.floor(Date.now() / 1000)}:R>`
            }
        ]
    }, logsChannel).catch(() => { })
};
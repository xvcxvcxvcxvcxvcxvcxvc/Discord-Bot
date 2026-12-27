const snipes = require("../../utils/snipeStore");
const Discord = require("discord.js");

module.exports = async (client, oldMessage, newMessage) => {
    try {
        if (!oldMessage || !newMessage) return;
        if (oldMessage.partial) oldMessage = await oldMessage.fetch().catch(() => oldMessage);
        if (newMessage.partial) newMessage = await newMessage.fetch().catch(() => newMessage);
        if (!newMessage.guild || !newMessage.author || newMessage.author.bot) return;
        if (!oldMessage.content && !newMessage.content) return;
        if (oldMessage.content === newMessage.content) return;
        snipes.saveEdited(oldMessage, newMessage);

        const logsChannel = await client.getLogs(newMessage.guild.id, "messages");
        if (!logsChannel) return;

        const safe = (value) => (String(value || "[No text content]").replace(/\x60/g, "'").slice(0, 1000));
        const row = new Discord.ActionRowBuilder().addComponents(
            new Discord.ButtonBuilder()
                .setEmoji("🔗")
                .setLabel("Jump to message")
                .setURL(`https://discord.com/channels/${newMessage.guild.id}/${newMessage.channelId}/${newMessage.id}`)
                .setStyle(Discord.ButtonStyle.Link),
        );

        await client.embed({
            title: "Message edited",
            desc: `A message was edited in <#${newMessage.channelId}>.`,
            fields: [
                { name: "Author", value: `${newMessage.author.tag || newMessage.author.username} (${newMessage.author.id})`.slice(0, 1024), inline: true },
                { name: "Channel", value: `<#${newMessage.channelId}>`, inline: true },
                { name: "Before", value: safe(oldMessage.content) },
                { name: "After", value: safe(newMessage.content) },
            ],
            components: [row],
        }, logsChannel);
    } catch (error) {
        console.error("[STRANGLE LOGGING] Message edit log failed:", error);
    }
};

const snipes = require("../../utils/snipeStore");
module.exports = async (client, message) => {
    try {
        if (!message) return;
        if (message.partial) message = await message.fetch().catch(() => message);
        snipes.saveDeleted(message);
        if (!message.guild || !message.author || message.author.bot) return;

        const logsChannel = await client.getLogs(message.guild.id, "messages");
        if (!logsChannel) return;

        const attachments = [...(message.attachments?.values?.() || [])]
            .slice(0, 8)
            .map((file) => `[${String(file.name || "Attachment").slice(0, 80)}](${file.url})`);
        const content = String(message.content || "").trim() || "[No text content]";
        const safe = (value, max = 1000) => String(value).replace(/\x60/g, "'").slice(0, max);
        const fields = [
            { name: "Author", value: `${message.author.tag || message.author.username} (${message.author.id})`.slice(0, 1024), inline: true },
            { name: "Channel", value: `<#${message.channelId}>`, inline: true },
            { name: "Message", value: safe(content, 1000) },
        ];
        if (attachments.length) fields.push({ name: "Attachments", value: attachments.join("\n").slice(0, 1000) });

        await client.embed({
            title: "Message deleted",
            desc: `A message was deleted in <#${message.channelId}>.`,
            fields,
        }, logsChannel);
    } catch (error) {
        console.error("[STRANGLE LOGGING] Message delete log failed:", error);
    }
};

const Discord = require("discord.js");
const createWebhook = require("../../utils/webhook");

module.exports = async (client, error) => {
    const message = String(error?.message || error || "Unknown voice error");
    const stack = String(error?.stack || "No stack trace available");
    console.error("[STRANGLE] Voice error:", error);

    const errorlog = createWebhook(client.webhooks.voiceErrorLogs);
    const embed = new Discord.EmbedBuilder()
        .setTitle("STRANGLE • VOICE ERROR")
        .addFields(
            { name: "Error", value: message.slice(0, 1024) },
            { name: "Stack trace", value: stack.slice(0, 1024) },
        )
        .setColor(client.config.colors.error || client.config.colors.normal);

    await errorlog.send({
        username: "Strangle Logs",
        embeds: [embed],
    }).catch((sendError) => {
        console.error("[STRANGLE] Could not send voice error log:", sendError);
    });
};

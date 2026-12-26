const Discord = require("discord.js");

/**
 * Create an optional webhook client.
 * Missing webhook credentials should disable logging, never prevent Strangle from starting.
 */
module.exports = (config) => {
    if (!config?.id || !config?.token) {
        return {
            send: async () => null,
        };
    }

    return new Discord.WebhookClient({
        id: config.id,
        token: config.token,
    });
};

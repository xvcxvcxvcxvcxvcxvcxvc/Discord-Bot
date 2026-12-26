const Discord = require("discord.js");

const Schema = require("../../database/models/functions");

module.exports = (client) => {
    client.templateEmbed = function () {
        return new Discord.EmbedBuilder()
            .setColor(client.config.colors.normal)
            .setAuthor({
                name: client.user?.username || "STRANGLE",
                iconURL: client.user?.displayAvatarURL({ size: 128 })
            })
            .setFooter({
                text: "STRANGLE  /  SERVER MANAGEMENT",
                iconURL: client.user?.displayAvatarURL({ size: 128 })
            })
            .setTimestamp();
    };

    const guildSettings = async (interaction) => {
        const guildId = interaction?.guildId || interaction?.guild?.id;
        if (!guildId) return null;
        return Schema.findOne({ Guild: guildId });
    };

    const permissionText = (perms) => Array.isArray(perms) ? perms.join(", ") : String(perms || "the required");

    client.errNormal = async function ({ embed = client.templateEmbed(), error, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  SOMETHING WENT WRONG", iconURL: client.user?.displayAvatarURL({ size: 128 }) })
            .setDescription(`**Unable to complete that.**\n\n${String(error || "Please try again in a moment.").slice(0, 4000)}`)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.errUsage = async function ({ embed = client.templateEmbed(), usage, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  COMMAND GUIDE", iconURL: client.user?.displayAvatarURL({ size: 128 }) })
            .setDescription("Use the command with the correct format:\n\n```\n" + String(usage || "See /help for usage.").slice(0, 1800) + "\n```")
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.errMissingPerms = async function ({ embed = client.templateEmbed(), perms, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  ACCESS REQUIRED", iconURL: client.user?.displayAvatarURL({ size: 128 }) })
            .setDescription(`You need the **${permissionText(perms)}** permission to use this command.`)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.errNoPerms = async function ({ embed = client.templateEmbed(), perms, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  BOT PERMISSIONS", iconURL: client.user?.displayAvatarURL({ size: 128 }) })
            .setDescription(`Strangle needs the **${permissionText(perms)}** permission to do that. Update my role permissions and try again.`)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.errWait = async function ({ embed = client.templateEmbed(), time, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  COOLDOWN", iconURL: client.user?.displayAvatarURL({ size: 128 }) })
            .setDescription(`This command is on cooldown. Try again <t:${Number(time) || Math.floor(Date.now() / 1000)}:R>.`)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.succNormal = async function ({ embed = client.templateEmbed(), text, fields, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  COMPLETED", iconURL: client.user?.displayAvatarURL({ size: 128 }) })
            .setDescription(String(text || "Done."))
            .setColor(client.config.colors.succes);
        if (fields) embed.addFields(fields);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.embed = async function ({ embed = client.templateEmbed(), title, desc, color, image, author, url, footer, thumbnail, fields, content, components, type }, interaction) {
        const functiondata = await guildSettings(interaction);
        if (title) embed.setTitle(String(title).slice(0, 256));
        if (desc) embed.setDescription(String(desc).slice(0, 4096));
        if (image) embed.setImage(image);
        if (thumbnail) embed.setThumbnail(thumbnail);
        if (fields) embed.addFields(fields);
        if (author) embed.setAuthor(author);
        if (url) embed.setURL(url);
        if (footer) embed.setFooter({ text: String(footer).slice(0, 2048), iconURL: client.user?.displayAvatarURL({ size: 128 }) });
        if (color) embed.setColor(color);
        else if (functiondata?.Color) embed.setColor(functiondata.Color);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.simpleEmbed = async function ({ title, desc, color, image, author, thumbnail, fields, url, content, components, type }, interaction) {
        const functiondata = await guildSettings(interaction);
        const embed = client.templateEmbed();
        if (title) embed.setTitle(String(title).slice(0, 256));
        if (desc) embed.setDescription(String(desc).slice(0, 4096));
        if (image) embed.setImage(image);
        if (thumbnail) embed.setThumbnail(thumbnail);
        if (fields) embed.addFields(fields);
        if (author) embed.setAuthor(Array.isArray(author) ? { name: author[0], iconURL: author[1] } : author);
        if (url) embed.setURL(url);
        if (color) embed.setColor(color);
        else if (functiondata?.Color) embed.setColor(functiondata.Color);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.sendEmbed = async function ({ embeds, content, components, type }, interaction) {
        if (!interaction) throw new TypeError("An interaction is required to send an embed.");
        const payload = { embeds, content, components };
        const action = String(type || "").toLowerCase();

        switch (action) {
            case "edit":
                return interaction.edit(payload);
            case "editreply":
            case "ephemeraledit":
                return interaction.editReply(payload);
            case "reply":
                return interaction.reply({ ...payload, withResponse: true });
            case "update":
                return interaction.update(payload);
            case "ephemeral":
                return interaction.reply({ ...payload, flags: Discord.MessageFlags.Ephemeral, withResponse: true });
            default:
                if (interaction.deferred || interaction.replied) return interaction.editReply(payload);
                if (typeof interaction.reply === "function") return interaction.reply({ ...payload, withResponse: true });
                if (typeof interaction.send === "function") return interaction.send(payload);
                throw new TypeError("This interaction does not support sending a reply.");
        }
    };
};

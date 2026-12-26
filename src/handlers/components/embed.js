const Discord = require('discord.js');

const Schema = require("../../database/models/functions");

module.exports = (client) => {
    client.templateEmbed = function () {
        return new Discord.EmbedBuilder()
            .setColor(client.config.colors.normal)
            .setFooter({
                text: "STRANGLE  /  SERVER MANAGEMENT",
                iconURL: client.user.displayAvatarURL({ size: 128 })
            })
            .setTimestamp();
    };

    client.errNormal = async function ({ embed = client.templateEmbed(), error, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  SOMETHING WENT WRONG", iconURL: client.user.displayAvatarURL({ size: 128 }) })
            .setDescription(`**Unable to complete that.**\n\n${error}`)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.errUsage = async function ({ embed = client.templateEmbed(), usage, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  COMMAND GUIDE", iconURL: client.user.displayAvatarURL({ size: 128 }) })
            .setDescription(`Use the command with the correct format:\n\n\\`\\`\\`\n${usage}\n\\`\\`\\``)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.errMissingPerms = async function ({ embed = client.templateEmbed(), perms, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  ACCESS REQUIRED", iconURL: client.user.displayAvatarURL({ size: 128 }) })
            .setDescription(`You need the **${perms}** permission to use this command.`)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.errNoPerms = async function ({ embed = client.templateEmbed(), perms, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  BOT PERMISSIONS", iconURL: client.user.displayAvatarURL({ size: 128 }) })
            .setDescription(`Strangle needs the **${perms}** permission to do that. Update my role permissions and try again.`)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.errWait = async function ({ embed = client.templateEmbed(), time, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  COOLDOWN", iconURL: client.user.displayAvatarURL({ size: 128 }) })
            .setDescription(`This command is on cooldown. Try again <t:${time}:R>.`)
            .setColor(client.config.colors.error);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.succNormal = async function ({ embed = client.templateEmbed(), text, fields, type, content, components }, interaction) {
        embed
            .setAuthor({ name: "STRANGLE  /  COMPLETED", iconURL: client.user.displayAvatarURL({ size: 128 }) })
            .setDescription(text)
            .setColor(client.config.colors.succes);
        if (fields) embed.addFields(fields);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.embed = async function ({ embed = client.templateEmbed(), title, desc, color, image, author, url, footer, thumbnail, fields, content, components, type }, interaction) {
        if (!interaction.guild) interaction.guild = { id: "0" };
        const functiondata = await Schema.findOne({ Guild: interaction.guild.id });

        if (title) embed.setTitle(title);
        if (desc && desc.length >= 2048) embed.setDescription(desc.slice(0, 2044) + "...");
        else if (desc) embed.setDescription(desc);
        if (image) embed.setImage(image);
        if (thumbnail) embed.setThumbnail(thumbnail);
        if (fields) embed.addFields(fields);
        if (author) embed.setAuthor(author);
        if (url) embed.setURL(url);
        if (footer) embed.setFooter({ text: footer, iconURL: client.user.displayAvatarURL({ size: 128 }) });
        if (color) embed.setColor(color);
        else if (functiondata?.Color) embed.setColor(functiondata.Color);
        return client.sendEmbed({ embeds: [embed], content, components, type }, interaction);
    };

    client.simpleEmbed = async function ({ title, desc, color, image, author, thumbnail, fields, url, content, components, type }, interaction) {
        const functiondata = await Schema.findOne({ Guild: interaction.guild.id });
        const embed = client.templateEmbed();

        if (title) embed.setTitle(title);
        if (desc && desc.length >= 2048) embed.setDescription(desc.slice(0, 2044) + "...");
        else if (desc) embed.setDescription(desc);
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
        const payload = { embeds, content, components, withResponse: true };
        if (type && type.toLowerCase() === "edit") return interaction.edit(payload).catch(() => {});
        if (type && type.toLowerCase() === "editreply") return interaction.editReply(payload).catch(() => {});
        if (type && type.toLowerCase() === "reply") return interaction.reply(payload).catch(() => {});
        if (type && type.toLowerCase() === "update") return interaction.update(payload).catch(() => {});
        if (type && type.toLowerCase() === "ephemeraledit") return interaction.editReply({ ...payload, flags: Discord.MessageFlags.Ephemeral }).catch(() => {});
        if (type && type.toLowerCase() === "ephemeral") return interaction.reply({ ...payload, flags: Discord.MessageFlags.Ephemeral }).catch(() => {});
        return interaction.send(payload).catch(() => {});
    };
};

const Discord = require("discord.js");
const moment = require("moment");
require("moment-duration-format");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const results = await Promise.all([
    client.shard.broadcastEval((bot) => bot.guilds.cache.size),
    client.shard.broadcastEval((bot) => bot.guilds.cache.reduce((total, guild) => total + guild.memberCount, 0)),
    client.shard.broadcastEval((bot) => bot.channels.cache.size),
    client.shard.broadcastEval((bot) => bot.voice.adapters.size),
  ]);

  const sum = (values) => values.reduce((total, value) => total + value, 0);
  const totalGuilds = sum(results[0]);
  const totalMembers = sum(results[1]);
  const totalChannels = sum(results[2]);
  const totalVoice = sum(results[3]);
  const duration = moment.duration(client.uptime).format("D [days], H [hrs], m [mins]");
  const embed = new Discord.EmbedBuilder()
    .setColor(client.config.colors.normal)
    .setAuthor({ name: "STRANGLE  /  BOT OVERVIEW", iconURL: client.user.displayAvatarURL({ size: 256 }) })
    .setDescription("**One toolkit. Total server control.**\nModeration, automation, music, community tools and more — all in one place.")
    .setThumbnail(client.user.displayAvatarURL({ size: 512 }))
    .addFields(
      { name: "NETWORK", value: `**${totalGuilds.toLocaleString()}** servers\n**${totalMembers.toLocaleString()}** members\n**${totalChannels.toLocaleString()}** channels`, inline: true },
      { name: "THIS SHARD", value: `**${client.guilds.cache.size.toLocaleString()}** servers\n**${client.commands.size.toLocaleString()}** commands\n**${totalVoice.toLocaleString()}** voice connections`, inline: true },
      { name: "PERFORMANCE", value: `**Uptime**  ${duration}\n**Gateway**  ${Math.round(client.ws.ping)} ms\n**Memory**  ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)} MB`, inline: false },
      { name: "RUNTIME", value: `Node.js ${process.version}\nDiscord.js v${Discord.version}\nStrangle v${require(`${process.cwd()}/package.json`).version}`, inline: true },
      { name: "IDENTITY", value: `**Bot**  ${client.user.username}\n**ID**  \`${client.user.id}\`\n**Created**  <t:${Math.floor(client.user.createdTimestamp / 1000)}:D>`, inline: true },
      { name: "GET STARTED", value: `[Invite Strangle](${client.config.discord.botInvite})  ·  [Support server](https://discord.gg/)`, inline: false },
    )
    .setFooter({ text: "STRANGLE  /  SERVER MANAGEMENT", iconURL: client.user.displayAvatarURL({ size: 128 }) })
    .setTimestamp();

  return client.sendEmbed({ embeds: [embed], type: "editreply" }, interaction);
};

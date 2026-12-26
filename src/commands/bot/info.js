const Discord = require("discord.js");
const moment = require("moment");
require("moment-duration-format");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction, args) => {
  const promises = [
    client.shard.broadcastEval((client) => client.guilds.cache.size),
    client.shard.broadcastEval((client) =>
      client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0),
    ),
    client.shard.broadcastEval((client) => client.channels.cache.size),
    client.shard.broadcastEval((client) => client.voice.adapters.size),
  ];
  return Promise.all(promises).then(async (results) => {
    const totalGuilds = results[0].reduce(
      (acc, guildCount) => acc + guildCount,
      0,
    );
    const totalMembers = results[1].reduce(
      (acc, memberCount) => acc + memberCount,
      0,
    );
    const totalChannels = results[2].reduce(
      (acc, channelCount) => acc + channelCount,
      0,
    );
    const totalVoice = results[3].reduce(
      (acc, voiceCount) => acc + voiceCount,
      0,
    );

    const duration = moment
      .duration(client.uptime)
      .format("\`D\` [days], \`H\` [hrs], \`m\` [mins], \`s\` [secs]");

    client.embed(
      {
        title: `STRANGLE  •  SYSTEM OVERVIEW`,
        thumbnail: client.user.avatarURL({ size: 1024 }),
        fields: [
          {
            name: "◈ ABOUT STRANGLE",
            value: `Strangle runs your whole server: moderation, music, economy, games, tickets and much more.`,
            inline: false,
          },
          {
            name: "SYSTEM PROFILE",
            value: `\u200b`,
            inline: false,
          },
          {
            name: "🤖 Name",
            value: `${client.user.username}`,
            inline: true,
          },
          {
            name: "🆔 ID",
            value: `${client.user.id}`,
            inline: true,
          },
          {
            name: "💻 Shards",
            value: `\`${client.options.shardCount}\` shards`,
            inline: true,
          },
          {
            name: "💻 Commands",
            value: `\`${client.commands.size}\` commands`,
            inline: true,
          },
          {
            name: "🌐 Servers",
            value: `\`${totalGuilds}\` servers`,
            inline: true,
          },
          {
            name: "🌐 Servers this shard",
            value: `\`${client.guilds.cache.size}\` servers`,
            inline: true,
          },
          {
            name: "👥 Members",
            value: `\`${totalMembers}\` members`,
            inline: true,
          },
          {
            name: "🔊 Connected channels",
            value: `\`${totalVoice}\` channels`,
            inline: true,
          },
          {
            name: "📺 Channels",
            value: `\`${totalChannels}\` channels`,
            inline: true,
          },
          {
            name: "📅 Created",
            value: `<t:${Math.round(client.user.createdTimestamp / 1000)}>`,
            inline: true,
          },

          {
            name: "LIVE SYSTEM STATUS",
            value: `\u200b`,
            inline: false,
          },
          {
            name: "🆙 Uptime",
            value: `${duration}`,
            inline: true,
          },
          {
            name: "⌛ API speed:",
            value: `\`${client.ws.ping}\`ms`,
            inline: true,
          },
          {
            name: "🏷 Version",
            value: `\`${require(`${process.cwd()}/package.json`).version}\``,
            inline: true,
          },
          {
            name: "🏷 Node.js Version",
            value: `\`${process.version}\``,
            inline: true,
          },
          {
            name: "📂 Discord.js Version",
            value: `\`${Discord.version}\``,
            inline: true,
          },
          {
            name: "💾 Memory",
            value: `\`${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)}\` MB`,
            inline: true,
          },
          {
            name: "↗ QUICK ACCESS",
            value: `[Invite Strangle](${client.config.discord.botInvite})`,
            inline: false,
          },
        ],
        type: "editreply",
      },
      interaction,
    );
  });
};

const Discord = require("discord.js");
const { Chalk } = require("chalk");
const chalk = new Chalk();
const { random } = require("mathjs");
const createWebhook = require("../../utils/webhook");

module.exports = async (client) => {
  const startLogs = createWebhook(client.webhooks.startLogs);
  require("../../utils/reminderScheduler").startReminderScheduler(client);

  console.log(`\u001b[0m`);
  console.log(
    chalk.blue(chalk.bold(`System`)),
    chalk.white(`>>`),
    chalk.red(`Shard #${client.shard.ids[0] + 1}`),
    chalk.green(`is ready!`),
  );
  console.log(
    chalk.blue(chalk.bold(`Strangle`)),
    chalk.white(`>>`),
    chalk.green(`Started on`),
    chalk.red(`${client.guilds.cache.size}`),
    chalk.green(`servers!`),
  );

  let embed = new Discord.EmbedBuilder()
    .setTitle(`🆙 Finishing shard`)
    .setDescription(`A shard just finished`)
    .addFields(
      {
        name: "🆔 ID",
        value: `${client.shard.ids[0] + 1}/${client.options.shardCount}`,
        inline: true,
      },
      { name: "📃 State", value: `Ready`, inline: true },
    )
    .setColor(client.config.colors.normal);
  startLogs.send({
    username: "Strangle Logs",
    embeds: [embed],
  });

  setInterval(async function () {
    const promises = [client.shard.fetchClientValues("guilds.cache.size")];
    return Promise.all(promises).then((results) => {
      const totalGuilds = results[0].reduce(
        (acc, guildCount) => acc + guildCount,
        0,
      );
      let statuttext;
      if (process.env.DISCORD_STATUS) {
        statuttext = process.env.DISCORD_STATUS.split(", ");
      } else {
        statuttext = [
          `Strangle | /help`,
          `Strangle | .help`,
          `Strangle in ${totalGuilds} servers`,
        ];
      }
      const randomText =
        statuttext[Math.floor(Math.random() * statuttext.length)];
      client.user.setPresence({
        activities: [{ name: randomText, type: Discord.ActivityType.Playing }],
        status: "online",
      });
    });
  }, 50000);
};

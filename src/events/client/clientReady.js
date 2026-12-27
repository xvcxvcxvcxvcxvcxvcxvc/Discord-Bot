const Discord = require("discord.js");
const { Chalk } = require("chalk");
const chalk = new Chalk();
const createWebhook = require("../../utils/webhook");

module.exports = async (client) => {
  const startLogs = createWebhook(client.webhooks.startLogs);
  require("../../utils/reminderScheduler").startReminderScheduler(client);
  require("../../utils/tempBanScheduler").startTempBanScheduler(client);

  const shardId = client.shard?.ids?.[0] ?? 0;
  const shardCount = client.options?.shardCount || 1;

  console.log("\u001b[0m");
  console.log(
    chalk.blue(chalk.bold("System")),
    chalk.white(">>"),
    chalk.red("Shard #" + (shardId + 1)),
    chalk.green("is ready!"),
  );
  console.log(
    chalk.blue(chalk.bold("Strangle")),
    chalk.white(">>"),
    chalk.green("Started on"),
    chalk.red(String(client.guilds.cache.size)),
    chalk.green("servers!"),
  );

  const readyEmbed = new Discord.EmbedBuilder()
    .setTitle("🆙 Finishing shard")
    .setDescription("A shard just finished")
    .addFields(
      {
        name: "🆔 ID",
        value: (shardId + 1) + "/" + shardCount,
        inline: true,
      },
      { name: "📃 State", value: "Ready", inline: true },
    )
    .setColor(client.config.colors.normal);

  await startLogs.send({
    username: "Strangle Logs",
    embeds: [readyEmbed],
  }).catch((error) => {
    console.warn("[STRANGLE LOGGING] Startup webhook unavailable:", error?.message || error);
  });

  let presenceUpdateRunning = false;
  const presenceTimer = setInterval(async () => {
    if (presenceUpdateRunning) return;
    presenceUpdateRunning = true;

    try {
      const results = client.shard
        ? await client.shard.fetchClientValues("guilds.cache.size")
        : [client.guilds.cache.size];
      const totalGuilds = results.reduce((total, guildCount) => total + Number(guildCount || 0), 0);

      const configuredStatuses = String(process.env.DISCORD_STATUS || "")
        .split(",")
        .map((status) => status.trim())
        .filter(Boolean);

      const statuses = configuredStatuses.length
        ? configuredStatuses
        : [
            "Strangle | /help",
            "Strangle | .help",
            "Strangle in " + totalGuilds + " servers",
          ];

      const activity = statuses[Math.floor(Math.random() * statuses.length)];
      if (!client.user) return;

      await client.user.setPresence({
        activities: [{ name: activity, type: Discord.ActivityType.Playing }],
        status: "online",
      });
    } catch (error) {
      console.warn("[STRANGLE PRESENCE] Could not refresh presence:", error?.message || error);
    } finally {
      presenceUpdateRunning = false;
    }
  }, 50_000);

  presenceTimer.unref?.();
};

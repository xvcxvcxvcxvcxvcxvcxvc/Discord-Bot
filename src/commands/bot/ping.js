const mongoose = require("mongoose");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const startedAt = Date.now();

  await client.simpleEmbed(
    {
      desc: "Checking Strangle's connections…",
      type: "editreply",
    },
    interaction,
  );

  const responseMs = Date.now() - startedAt;
  const gatewayMs = Number.isFinite(client.ws.ping) ? Math.round(client.ws.ping) : null;

  let databaseMs = null;
  try {
    const databaseStartedAt = Date.now();
    await mongoose.connection.db.admin().ping();
    databaseMs = Date.now() - databaseStartedAt;
  } catch (error) {
    client.emit("errorCreate", error, "bot-ping-database", interaction);
  }

  const format = (value) => value === null ? "Unavailable" : `${value} ms`;
  return client.embed(
    {
      title: "STRANGLE  /  CONNECTION STATUS",
      desc: "A live health check of the services Strangle depends on.",
      fields: [
        { name: "BOT RESPONSE", value: format(responseMs), inline: true },
        { name: "DISCORD GATEWAY", value: format(gatewayMs), inline: true },
        { name: "DATABASE", value: format(databaseMs), inline: true },
      ],
      type: "editreply",
    },
    interaction,
  );
};

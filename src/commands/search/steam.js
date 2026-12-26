const pop = require("popcat-wrapper");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  await interaction.deferReply({ withResponse: true });
  const name = interaction.options.getString("name", true).trim();

  if (!name || name.length > 100) {
    return client.errNormal({ error: "Enter an application name up to 100 characters long.", type: "editreply" }, interaction);
  }

  try {
    const app = await pop.steam(name);
    if (!app?.name) {
      return client.errNormal({ error: "I couldn't find that Steam application.", type: "editreply" }, interaction);
    }

    const developers = Array.isArray(app.developers) ? app.developers.join(", ") : "Unavailable";
    const publishers = Array.isArray(app.publishers) ? app.publishers.join(", ") : "Unavailable";
    const description = String(app.description || "No description is available.").slice(0, 1000);

    return client.embed({
      title: `Steam · ${String(app.name).slice(0, 200)}`,
      thumbnail: app.thumbnail,
      fields: [
        { name: "Description", value: description, inline: false },
        { name: "Developers", value: developers.slice(0, 1024), inline: true },
        { name: "Publishers", value: publishers.slice(0, 1024), inline: true },
        { name: "Price", value: String(app.price || "Unavailable").slice(0, 256), inline: true },
      ],
      type: "editreply",
    }, interaction);
  } catch (error) {
    return client.errNormal({
      error: "Steam information is temporarily unavailable or that application could not be found.",
      type: "editreply",
    }, interaction);
  }
};

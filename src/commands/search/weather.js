const weather = require("../../packages/weather-js/index.js");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const locationQuery = interaction.options.getString("location", true).trim();
  if (!locationQuery || locationQuery.length > 100) {
    return client.errNormal({ error: "Enter a location up to 100 characters long.", type: "editreply" }, interaction);
  }

  await interaction.deferReply({ withResponse: true });

  try {
    const result = await new Promise((resolve, reject) => {
      weather.find({ search: locationQuery, degreeType: "C" }, (error, locations) => {
        if (error) return reject(error);
        resolve(locations);
      });
    });

    const current = result?.[0]?.current;
    const location = result?.[0]?.location;
    if (!current || !location) {
      return client.errNormal({ error: "I couldn't find that location. Check the spelling and try again.", type: "editreply" }, interaction);
    }

    return client.embed({
      title: `Weather · ${String(current.skytext || "Current conditions").slice(0, 180)}`,
      desc: `Weather for ${String(current.observationpoint || location.name || locationQuery).slice(0, 200)}`,
      thumbnail: current.imageUrl,
      fields: [
        { name: "Temperature", value: `${current.temperature ?? "—"}°C`, inline: true },
        { name: "Feels like", value: `${current.feelslike ?? "—"}°C`, inline: true },
        { name: "Humidity", value: `${current.humidity ?? "—"}%`, inline: true },
        { name: "Wind", value: String(current.winddisplay || "Unavailable").slice(0, 100), inline: true },
        { name: "Timezone", value: `UTC${location.timezone ?? "?"}`, inline: true },
      ],
      type: "editreply",
    }, interaction);
  } catch (error) {
    return client.errNormal({
      error: "The weather service is unavailable right now. Please try again later.",
      type: "editreply",
    }, interaction);
  }
};

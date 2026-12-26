const Discord = require("discord.js");
const mongoose = require("mongoose");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction, args) => {
  client
    .simpleEmbed(
      {
        desc: `${client.emotes.animated.loading} Calculating ping...`,
        type: "editreply",
      },
      interaction,
    )
    .then((resultMessage) => {
      const ping = Math.floor(
        resultMessage.createdTimestamp - interaction.createdTimestamp,
      );

      mongoose.connection.db.admin().ping(function (err, result) {
        var mongooseSeconds = (result.ok % 60000) / 1000;
        var pingSeconds = (ping % 60000) / 1000;
        var apiSeconds = (client.ws.ping % 60000) / 1000;

        client.embed(
          {
            title: `${client.emotes.normal.pong} STRANGLE  •  CONNECTION STATUS`,
            desc: `Live response times across Strangle services.`,
            fields: [
              {
                name: "◈ STRANGLE RESPONSE",
                value: `${ping}ms (${pingSeconds}s)`,
                inline: true,
              },
              {
                name: "◈ DISCORD API",
                value: `${client.ws.ping}ms (${apiSeconds}s)`,
                inline: true,
              },
              {
                name: "◈ DATABASE",
                value: `${result.ok}ms (${mongooseSeconds}s)`,
                inline: true,
              },
            ],
            type: "editreply",
          },
          interaction,
        );
      });
    });
};

const generator = require("generate-password");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const password = generator.generate({
    length: 18,
    numbers: true,
    symbols: true,
    strict: true,
  });

  try {
    await interaction.user.send({
      embeds: [
        client.templateEmbed()
          .setTitle("STRANGLE  /  GENERATED PASSWORD")
          .setDescription("Your password is ready. Store it somewhere safe and never share it.")
          .addFields(
            { name: "Password", value: `||${password}||`, inline: false },
            { name: "Length", value: "18 characters", inline: true },
          ),
      ],
      allowedMentions: { parse: [] },
    });

    return client.succNormal({
      text: "I sent your generated password to your DMs. It is hidden behind a spoiler.",
      type: "editreply",
    }, interaction);
  } catch (error) {
    return client.errNormal({
      error: "I couldn't DM you. Enable direct messages from Strangle and try again. Your password was not posted publicly.",
      type: "editreply",
    }, interaction);
  }
};

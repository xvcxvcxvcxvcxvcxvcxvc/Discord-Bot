const translate = require("@iamtraction/google-translate");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const language = interaction.options.getString("language", true).trim();
  const text = interaction.options.getString("text", true).trim();

  if (!text || text.length > 3000 || !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/i.test(language)) {
    return client.errNormal({
      error: "Provide up to 3,000 characters of text and a valid language code such as en, es, or fr.",
      type: "editreply",
    }, interaction);
  }

  try {
    const result = await translate(text, { to: language });
    return client.embed({
      title: "Translation complete",
      fields: [
        { name: "Original", value: text.slice(0, 1024), inline: false },
        { name: "Translated", value: String(result.text || "No translation returned.").slice(0, 1024), inline: false },
      ],
      type: "editreply",
    }, interaction);
  } catch (error) {
    return client.errNormal({
      error: "The translation service could not complete that request. Check the language code and try again.",
      type: "editreply",
    }, interaction);
  }
};

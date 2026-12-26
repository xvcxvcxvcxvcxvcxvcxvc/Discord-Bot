const fetch = require("node-fetch");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const word = interaction.options.getString("word", true).trim();

  if (!word || word.length > 80) {
    return client.errNormal({
      error: "Enter a word or short phrase between 1 and 80 characters.",
      type: "editreply",
    }, interaction);
  }

  try {
    const response = await fetch(`https://anagramica.com/all/${encodeURIComponent(word)}`, {
      timeout: 10_000,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`Anagram service returned HTTP ${response.status}`);

    const json = await response.json();
    const words = Array.isArray(json?.all) ? json.all.slice(0, 35) : [];
    if (!words.length) {
      return client.errNormal({ error: "No anagrams were found for that input.", type: "editreply" }, interaction);
    }

    const result = words.map((entry) => String(entry)).join("\n").slice(0, 1024);
    return client.embed({
      title: "Anagram results",
      desc: `Possible words formed from **${word.replace(/[*_~`|]/g, "")}**`,
      fields: [{ name: "Matches", value: result, inline: false }],
      type: "editreply",
    }, interaction);
  } catch (error) {
    return client.errNormal({
      error: "The anagram service is unavailable right now. Please try again later.",
      type: "editreply",
    }, interaction);
  }
};

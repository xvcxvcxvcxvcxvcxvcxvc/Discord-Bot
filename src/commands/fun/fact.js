const fetch = require("node-fetch");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  try {
    const response = await fetch("https://uselessfacts.jsph.pl/random.json?language=en", {
      timeout: 10_000,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Facts API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const fact = String(data?.text || "").trim();
    if (!fact) throw new Error("Facts API returned an empty response.");

    return client.embed({
      title: "A random fact",
      desc: fact.slice(0, 4000),
      type: "editreply",
    }, interaction);
  } catch (error) {
    return client.errNormal({
      error: "I couldn't retrieve a fact right now. Please try again.",
      type: "editreply",
    }, interaction);
  }
};

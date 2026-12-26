const axios = require("axios");

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const coin = interaction.options.getString("coin", true).trim().toLowerCase();
  const currency = interaction.options.getString("currency", true).trim().toLowerCase();

  if (!/^[a-z0-9-]{1,80}$/.test(coin) || !/^[a-z]{3,8}$/.test(currency)) {
    return client.errNormal({ error: "Enter a valid CoinGecko coin ID and currency code.", type: "editreply" }, interaction);
  }

  try {
    const { data } = await axios.get(
      "https://api.coingecko.com/api/v3/simple/price",
      {
        params: { ids: coin, vs_currencies: currency },
        timeout: 10_000,
      },
    );
    const price = data?.[coin]?.[currency];
    if (typeof price !== "number" || !Number.isFinite(price)) {
      return client.errNormal({ error: "No price was found. Check the coin ID and currency code.", type: "editreply" }, interaction);
    }

    return client.embed({
      title: "Crypto price",
      desc: `**1 ${coin}** = **${price.toLocaleString(undefined, { maximumFractionDigits: 12 })} ${currency.toUpperCase()}**`,
      type: "editreply",
    }, interaction);
  } catch (error) {
    return client.errNormal({
      error: error.response?.status === 429
        ? "The price service is rate-limited. Please try again shortly."
        : "The price service is unavailable right now. Please try again later.",
      type: "editreply",
    }, interaction);
  }
};

const { EmbedBuilder } = require("discord.js");

const PLATFORMS = {
  instagram: { label: "Instagram", url: (name) => `https://www.instagram.com/${name}/` },
  tiktok: { label: "TikTok", url: (name) => `https://www.tiktok.com/@${name}` },
  x: { label: "X (Twitter)", url: (name) => `https://x.com/${name}` },
  youtube: { label: "YouTube", url: (name) => `https://www.youtube.com/@${name}` },
  twitch: { label: "Twitch", url: (name) => `https://www.twitch.tv/${name}` },
  github: { label: "GitHub", url: (name) => `https://github.com/${name}` },
  reddit: { label: "Reddit", url: (name) => `https://www.reddit.com/user/${name}/` },
  threads: { label: "Threads", url: (name) => `https://www.threads.net/@${name}` },
};

/**
 * Generate direct links to public profile pages for a supplied handle.
 * The destination platforms determine whether a profile actually exists.
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const rawUsername = interaction.options.getString("username", true).trim();
  const platform = interaction.options.getString("platform") || "all";
  const username = rawUsername.replace(/^@+/, "");

  await interaction.deferReply({ withResponse: true });

  if (!/^[a-zA-Z0-9._-]{1,30}$/.test(username)) {
    return client.errNormal(
      { error: "Enter a username containing only letters, numbers, periods, underscores, or hyphens (maximum 30 characters).", type: "editreply" },
      interaction,
    );
  }

  const selected = platform === "all"
    ? Object.entries(PLATFORMS)
    : Object.entries(PLATFORMS).filter(([key]) => key === platform);

  if (!selected.length) {
    return client.errNormal({ error: "That social platform is not supported.", type: "editreply" }, interaction);
  }

  const links = selected.map(([, site]) => `[${site.label}](${site.url(encodeURIComponent(username))})`);
  const embed = client.templateEmbed()
    .setTitle(`Social lookup · @${username}`)
    .setDescription(links.join("\n"))
    .addFields({
      name: "Lookup note",
      value: "These are direct public-profile links generated from the handle. A link does not confirm that an account exists or that it belongs to a particular person.",
    });

  return interaction.editReply({ embeds: [embed] });
};

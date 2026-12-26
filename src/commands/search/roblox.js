const axios = require("axios");

/**
 * Look up public Roblox profile information using Roblox's public Users API.
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const input = interaction.options.getString("username", true).trim();
  await interaction.deferReply({ withResponse: true });

  try {
    let userId = /^\d+$/.test(input) ? input : null;

    if (!userId) {
      const lookup = await axios.post(
        "https://users.roblox.com/v1/usernames/users",
        { usernames: [input], excludeBannedUsers: false },
        { timeout: 10000, headers: { "Content-Type": "application/json" } },
      );
      userId = lookup.data?.data?.[0]?.id?.toString();
    }

    if (!userId) {
      return client.errNormal(
        { error: `No Roblox account was found for \`${input}\`.`, type: "editreply" },
        interaction,
      );
    }

    const [profileResponse, thumbnailResponse] = await Promise.all([
      axios.get(`https://users.roblox.com/v1/users/${encodeURIComponent(userId)}`, { timeout: 10000 }),
      axios.get("https://thumbnails.roblox.com/v1/users/avatar", {
        params: { userIds: userId, size: "420x420", format: "Png", isCircular: false },
        timeout: 10000,
      }).catch(() => null),
    ]);

    const user = profileResponse.data;
    const avatar = thumbnailResponse?.data?.data?.[0]?.imageUrl;
    const created = user.created ? Math.floor(new Date(user.created).getTime() / 1000) : null;
    const description = String(user.description || "").trim();

    const embed = client.templateEmbed()
      .setColor(client.config.colors.normal)
      .setTitle(user.displayName && user.displayName !== user.name
        ? `${user.displayName} (@${user.name})`
        : user.name)
      .setURL(`https://www.roblox.com/users/${user.id}/profile`)
      .setDescription(description ? description.slice(0, 1000) : "This user has no public profile description.")
      .addFields(
        { name: "Username", value: `\`${user.name}\``, inline: true },
        { name: "User ID", value: `\`${user.id}\``, inline: true },
        { name: "Account created", value: created ? `<t:${created}:D>\n<t:${created}:R>` : "Unavailable", inline: true },
        { name: "Account status", value: user.isBanned ? "Banned" : "Active", inline: true },
      );

    if (avatar) embed.setThumbnail(avatar);
    return interaction.editReply({ embeds: [embed] });
  } catch (error) {
    const status = error.response?.status;
    const message = status === 404
      ? "That Roblox account could not be found."
      : "Roblox could not be reached right now. Please try again in a moment.";
    return client.errNormal({ error: message, type: "editreply" }, interaction);
  }
};

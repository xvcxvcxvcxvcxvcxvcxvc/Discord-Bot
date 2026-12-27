/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const selectedUser = interaction.options.getUser("user") || interaction.user;
  // A forced fetch retrieves profile fields (including the banner hash) that
  // may not be present on the cached User object.
  const user = await client.users.fetch(selectedUser.id, { force: true }).catch(() => selectedUser);
  const bannerUrl = user.bannerURL({ size: 4096 });

  if (bannerUrl) {
    return client.embed(
      {
        title: `🖼️ ${user.username}'s banner`,
        desc: `[Open full-size banner](${bannerUrl})`,
        image: bannerUrl,
        type: "editreply",
      },
      interaction,
    );
  }

  if (user.hexAccentColor) {
    return client.embed(
      {
        title: `🎨 ${user.username}'s profile color`,
        desc: "This user doesn't have a profile banner. Here's their Discord profile accent color instead.",
        color: user.hexAccentColor,
        type: "editreply",
      },
      interaction,
    );
  }

  return client.embed(
    {
      title: `🖼️ ${user.username}'s banner`,
      desc: "This user hasn't set a Discord profile banner.",
      type: "editreply",
    },
    interaction,
  );
};

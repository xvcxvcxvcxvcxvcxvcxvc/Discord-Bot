/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const selectedUser = interaction.options.getUser("user") || interaction.user;
  const user = await client.users.fetch(selectedUser.id).catch(() => selectedUser);
  const avatarUrl = user.displayAvatarURL({ size: 4096 });

  return client.embed(
    {
      title: `🖼️ ${user.username}'s avatar`,
      desc: `[Open full-size avatar](${avatarUrl})`,
      image: avatarUrl,
      type: "editreply",
    },
    interaction,
  );
};

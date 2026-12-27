const model = require("../../database/models/badge");

const truncate = (value, limit = 1024) => {
  const text = String(value ?? "");
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
};

/**
 * @type {import("../../typings.d").Command}
 */
module.exports = async (client, interaction) => {
  const selectedUser = interaction.options.getUser("user") || interaction.user;
  if (!interaction.guild) {
    const user = await client.users.fetch(selectedUser.id, { force: true }).catch(() => selectedUser);
    const badges = await model.findOne({ User: user.id }).lean().catch(() => null);
    const badgeFlags = {
      DEVELOPER: client.emotes.badges.developer,
      BUGS: client.emotes.badges.bug,
      MANAGEMENT: client.emotes.badges.management,
      PREMIUM: client.emotes.badges.premium,
      SUPPORTER: client.emotes.badges.supporter,
      TEAM: client.emotes.badges.team,
      BOOSTER: client.emotes.badges.booster,
      PARTNER: client.emotes.badges.partner,
      VOTER: client.emotes.badges.voter,
      SUPPORT: client.emotes.badges.support,
      MODERATOR: client.emotes.badges.moderator,
      DESIGNER: client.emotes.badges.designer,
      MARKETING: client.emotes.badges.marketing,
    };
    const discordFlags = {
      ActiveDeveloper: "👨‍💻 Active Developer",
      BugHunterLevel1: "🐛 Bug Hunter",
      BugHunterLevel2: "🐛 Bug Hunter",
      CertifiedModerator: "👮 Certified Moderator",
      HypeSquadOnlineHouse1: "🏠 House Bravery",
      HypeSquadOnlineHouse2: "🏠 House Brilliance",
      HypeSquadOnlineHouse3: "🏠 House Balance",
      HypeSquadEvents: "🏠 HypeSquad Events",
      PremiumEarlySupporter: "👑 Early Supporter",
      Partner: "🤝 Partner",
      Staff: "🛡️ Discord Staff",
      TeamPseudoUser: "🛡️ Discord Team",
      VerifiedBot: "🤖 Verified Bot",
      VerifiedDeveloper: "👨‍💻 Verified Bot Developer",
    };
    const customBadges = Array.isArray(badges?.FLAGS)
      ? badges.FLAGS.map((flag) => badgeFlags[flag]).filter(Boolean)
      : [];
    const discordBadges = (user.flags?.toArray?.() || []).map((flag) => discordFlags[flag] || flag);
    const created = Math.floor(user.createdTimestamp / 1000);
    const avatarUrl = user.displayAvatarURL({ size: 1024 });
    const bannerUrl = user.bannerURL({ size: 1024 });
    return client.embed({
      title: "👤 User information",
      desc: `Public Discord profile for ${user}.`,
      thumbnail: avatarUrl,
      ...(bannerUrl ? { image: bannerUrl } : {}),
      fields: [
        { name: "Username", value: truncate(user.tag || user.username, 256), inline: true },
        { name: "Display name", value: truncate(user.globalName || user.username, 256), inline: true },
        { name: "User ID", value: `\`${user.id}\``, inline: true },
        { name: "Account created", value: `<t:${created}:F>\\n<t:${created}:R>`, inline: true },
        { name: "Discord badges", value: truncate(discordBadges.join(", ") || "None", 1024), inline: false },
        { name: "Strangle badges", value: truncate(customBadges.join(" ") || "None", 1024), inline: false },
        { name: "Server details", value: "Join date, server roles, and boost status are only available when running this command inside that server.", inline: false },
      ],
      type: "editreply",
    }, interaction);
  }

  const member = await interaction.guild.members.fetch(selectedUser.id).catch(() => null);
  if (!member) {
    return client.errNormal(
      { error: "That user is not a member of this server.", type: "editreply" },
      interaction,
    );
  }

  const badgeFlags = {
    DEVELOPER: client.emotes.badges.developer,
    BUGS: client.emotes.badges.bug,
    MANAGEMENT: client.emotes.badges.management,
    PREMIUM: client.emotes.badges.premium,
    SUPPORTER: client.emotes.badges.supporter,
    TEAM: client.emotes.badges.team,
    BOOSTER: client.emotes.badges.booster,
    PARTNER: client.emotes.badges.partner,
    VOTER: client.emotes.badges.voter,
    SUPPORT: client.emotes.badges.support,
    MODERATOR: client.emotes.badges.moderator,
    DESIGNER: client.emotes.badges.designer,
    MARKETING: client.emotes.badges.marketing,
  };

  const discordFlags = {
    ActiveDeveloper: "👨‍💻 Active Developer",
    BugHunterLevel1: "🐛 Bug Hunter",
    BugHunterLevel2: "🐛 Bug Hunter",
    CertifiedModerator: "👮 Certified Moderator",
    HypeSquadOnlineHouse1: "🏠 House Bravery",
    HypeSquadOnlineHouse2: "🏠 House Brilliance",
    HypeSquadOnlineHouse3: "🏠 House Balance",
    HypeSquadEvents: "🏠 HypeSquad Events",
    PremiumEarlySupporter: "👑 Early Supporter",
    Partner: "🤝 Partner",
    Staff: "🛡️ Discord Staff",
    TeamPseudoUser: "🛡️ Discord Team",
    VerifiedBot: "🤖 Verified Bot",
    VerifiedDeveloper: "👨‍💻 Verified Bot Developer",
  };

  const badges = await model.findOne({ User: member.user.id }).lean().catch(() => null);
  const customBadges = Array.isArray(badges?.FLAGS)
    ? badges.FLAGS.map((flag) => badgeFlags[flag]).filter(Boolean)
    : [];
  const publicFlags = member.user.flags?.toArray?.() || [];
  const discordBadges = publicFlags.map((flag) => discordFlags[flag] || flag);
  const roles = member.roles.cache
    .filter((role) => role.id !== interaction.guild.id)
    .sort((a, b) => b.position - a.position);
  const roleNames = roles.map((role) => role.toString());
  const avatarUrl = member.user.displayAvatarURL({ size: 1024 });
  const bannerUrl = member.user.bannerURL({ size: 1024 });

  const fields = [
    { name: "Username", value: truncate(member.user.tag || member.user.username, 256), inline: true },
    { name: "Display name", value: truncate(member.displayName, 256), inline: true },
    { name: "User ID", value: `\`${member.user.id}\``, inline: true },
    { name: "Account created", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>\n<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
    { name: "Joined this server", value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>\n<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : "Unknown", inline: true },
    { name: "Boosting", value: member.premiumSinceTimestamp ? `Since <t:${Math.floor(member.premiumSinceTimestamp / 1000)}:D>` : "Not boosting", inline: true },
    { name: `Roles (${roles.size})`, value: truncate(roleNames.slice(0, 18).join(", ") || "No roles", 1024), inline: false },
    { name: "Discord badges", value: truncate(discordBadges.join(", ") || "None", 1024), inline: false },
    { name: "Strangle badges", value: truncate(customBadges.join(" ") || "None", 1024), inline: false },
  ];

  return client.embed(
    {
      title: "👤 User information",
      desc: `Information for ${member.user} in **${interaction.guild.name}**`,
      thumbnail: avatarUrl,
      ...(bannerUrl ? { image: bannerUrl } : {}),
      fields,
      type: "editreply",
    },
    interaction,
  );
};

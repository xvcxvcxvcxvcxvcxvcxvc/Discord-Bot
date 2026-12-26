const test = require("node:test");
const assert = require("node:assert/strict");
const Discord = require("discord.js");
const { getModerationHierarchyError } = require("../src/utils/moderationChecks");

function member(id, position, { admin = false, bannable = true, kickable = true, moderatable = true } = {}) {
  return {
    id,
    permissions: { has: (permission) => admin && permission === Discord.PermissionFlagsBits.Administrator },
    roles: { highest: { comparePositionTo: (other) => position - other.position, position } },
    bannable,
    kickable,
    moderatable,
  };
}
const guild = { ownerId: "owner" };

test("requires the moderator role to be higher for ordinary moderators", () => {
  assert.equal(getModerationHierarchyError(guild, member("mod", 10), member("target", 5), "ban"), null);
  assert.match(getModerationHierarchyError(guild, member("mod", 5), member("target", 10), "ban"), /highest role/);
});

test("allows server owner and administrators to pass actor hierarchy checks", () => {
  assert.equal(getModerationHierarchyError(guild, member("owner", 1), member("target", 10), "ban"), null);
  assert.equal(getModerationHierarchyError(guild, member("admin", 1, { admin: true }), member("target", 10), "kick"), null);
});

test("always respects server owner protection and bot actionability", () => {
  assert.match(getModerationHierarchyError(guild, member("admin", 99, { admin: true }), member("owner", 1), "ban"), /owner/);
  assert.match(getModerationHierarchyError(guild, member("mod", 99), member("target", 1, { bannable: false }), "ban"), /cannot moderate/);
});

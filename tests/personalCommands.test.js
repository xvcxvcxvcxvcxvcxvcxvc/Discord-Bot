const test = require("node:test");
const assert = require("node:assert/strict");
const {
  supportsPersonalInstall,
  isPersonalCommandAllowed,
} = require("../src/config/personalCommands");

test("only intentionally supported command groups are registered for personal installs", () => {
  assert.equal(supportsPersonalInstall("help"), true);
  assert.equal(supportsPersonalInstall("bot"), true);
  assert.equal(supportsPersonalInstall("search"), true);
  assert.equal(supportsPersonalInstall("tools"), true);
  assert.equal(supportsPersonalInstall("moderation"), false);
  assert.equal(supportsPersonalInstall("tickets"), false);
});

test("personal installs allow only audited DM-safe bot commands", () => {
  for (const name of ["info", "ping", "changelogs", "uptime"]) {
    assert.equal(isPersonalCommandAllowed("bot", name), true, name);
  }
  assert.equal(isPersonalCommandAllowed("bot", "feedback"), false);
});

test("personal installs allow API lookup and utility commands", () => {
  assert.equal(isPersonalCommandAllowed("search", "roblox"), true);
  assert.equal(isPersonalCommandAllowed("search", "weather"), true);
  assert.equal(isPersonalCommandAllowed("tools", "calculator"), true);
  assert.equal(isPersonalCommandAllowed("tools", "decode"), true);
  assert.equal(isPersonalCommandAllowed("tools", "review"), false);
  assert.equal(isPersonalCommandAllowed("tools", "remind"), false);
});

test("category help is available without exposing guild-only handlers", () => {
  assert.equal(isPersonalCommandAllowed("help", null), true);
  assert.equal(isPersonalCommandAllowed("bot", "help"), true);
  assert.equal(isPersonalCommandAllowed("search", "help"), true);
  assert.equal(isPersonalCommandAllowed("moderation", "help"), false);
});

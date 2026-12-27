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
  assert.equal(isPersonalCommandAllowed("tools", "remind"), true);
});

test("category help is available without exposing guild-only handlers", () => {
  assert.equal(isPersonalCommandAllowed("help", null), true);
  assert.equal(isPersonalCommandAllowed("bot", "help"), true);
  assert.equal(isPersonalCommandAllowed("search", "help"), true);
  assert.equal(isPersonalCommandAllowed("moderation", "help"), false);
});

test("every personal-install allowlist entry has a registered subcommand and handler", () => {
  const path = require("node:path");
  const fs = require("node:fs");

  for (const [group, allowed] of Object.entries(require("../src/config/personalCommands").PERSONAL_COMMANDS)) {
    const command = require(path.join(__dirname, "../src/interactions/Command", group + ".js"));
    const registered = new Set(
      (command.data.toJSON().options || [])
        .filter((option) => option.type === 1)
        .map((option) => option.name),
    );

    for (const subcommand of allowed) {
      assert.equal(registered.has(subcommand), true, "/" + group + " " + subcommand + " is not registered");
      const handler = path.join(__dirname, "../src/commands", group, subcommand + ".js");
      assert.equal(fs.existsSync(handler), true, "Missing personal-install handler: " + handler);
    }
  }
});

test("personal-install commands are registered for user installs and private contexts", () => {
  const loader = require("node:fs").readFileSync(
    require("node:path").join(__dirname, "../src/handlers/loaders/commands.js"),
    "utf8",
  );

  assert.match(loader, /json\.integration_types\s*=\s*\[0,\s*1\]/);
  assert.match(loader, /json\.contexts\s*=\s*\[0,\s*1,\s*2\]/);
});

test("personal-app help hides guild-only categories and unsupported subcommands", () => {
  const { getVisibleCategories } = require("../src/interactions/Command/help");
  const categories = getVisibleCategories(true);

  assert.deepEqual(
    categories.map((category) => category.command).sort(),
    ["bot", "guild", "images", "search", "tools"],
  );

  const { PERSONAL_COMMANDS } = require("../src/config/personalCommands");
  for (const category of categories) {
    assert.deepEqual(
      category.items.filter((item) => !PERSONAL_COMMANDS[category.command].includes(item)),
      [],
    );
  }
});

test("guild permission checks are skipped only for allowlisted DM slash commands", () => {
  const { isPersonalPermissionContext } = require("../src/config/personalCommands");
  const dmInteraction = (commandName, subcommand) => ({
    guildId: null,
    guild: null,
    commandName,
    isChatInputCommand: () => true,
    options: { getSubcommand: () => subcommand },
  });

  assert.equal(isPersonalPermissionContext(dmInteraction("guild", "userinfo")), true);
  assert.equal(isPersonalPermissionContext(dmInteraction("images", "avatar")), true);
  assert.equal(isPersonalPermissionContext(dmInteraction("images", "banner")), true);
  assert.equal(isPersonalPermissionContext(dmInteraction("moderation", "ban")), false);
  assert.equal(isPersonalPermissionContext(dmInteraction("guild", "members")), false);
  assert.equal(isPersonalPermissionContext({
    ...dmInteraction("guild", "userinfo"),
    guildId: "123",
    guild: {},
  }), false);
});


test("standalone avatar, banner, and userinfo commands are registered for personal installs", () => {
  for (const name of ["avatar", "banner", "userinfo"]) {
    assert.equal(supportsPersonalInstall(name), true, "/" + name + " must support personal installs");
    assert.equal(isPersonalCommandAllowed(name, null), true, "/" + name + " must work without a subcommand");
    assert.equal(isPersonalCommandAllowed(name, "unexpected"), false);

    const command = require("../src/interactions/Command/" + name);
    const json = command.data.toJSON();
    assert.equal(json.name, name);
    assert.equal(json.options?.[0]?.name, "user");
    assert.equal(json.options?.[0]?.required, false);
    assert.match(command.run.toString(), /deferReply/);
  }
});

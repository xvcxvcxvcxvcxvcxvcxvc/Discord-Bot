const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const commandDirectory = path.join(__dirname, "..", "src", "interactions", "Command");
const commandFiles = fs.readdirSync(commandDirectory).filter((file) => file.endsWith(".js"));

function assertUniqueOptionNames(options, commandName, parent = "") {
  const names = new Set();
  for (const option of options || []) {
    assert.equal(names.has(option.name), false, `Duplicate option "${option.name}" in /${commandName} ${parent}`);
    names.add(option.name);

    if (option.options?.length) {
      assertUniqueOptionNames(option.options, commandName, `${parent} ${option.name}`.trim());
    }
  }
}

test("every slash-command module loads and exports a runnable command", () => {
  assert.ok(commandFiles.length > 0, "No slash-command modules were discovered");

  const registeredNames = new Set();
  for (const file of commandFiles) {
    const modulePath = path.join(commandDirectory, file);
    const command = require(modulePath);

    assert.ok(command?.data?.toJSON, `${file} is missing a serializable command definition`);
    assert.equal(typeof command.run, "function", `${file} is missing its run() handler`);

    const json = command.data.toJSON();
    assert.match(json.name, /^[a-z0-9_-]{1,32}$/, `${file} has an invalid command name`);
    assert.ok(json.description?.length > 0, `${file} is missing a command description`);
    assert.equal(registeredNames.has(json.name), false, `Duplicate application command: /${json.name}`);
    registeredNames.add(json.name);

    assertUniqueOptionNames(json.options, json.name);
  }
});

test("registered application commands stay within Discord's command count limit", () => {
  assert.ok(commandFiles.length <= 100, `Found ${commandFiles.length} slash commands; Discord allows at most 100 global chat-input commands per application`);
});

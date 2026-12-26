const test = require("node:test");
const assert = require("node:assert/strict");
const Discord = require("discord.js");

const installButtonHelper = require("../src/handlers/components/button");

function createHelper() {
    const client = {};
    installButtonHelper(client);
    return client.buttonReactions;
}

test("returns no rows when there are no reactions", async () => {
    const build = createHelper();
    assert.deepEqual(await build("test", []), []);
    assert.deepEqual(await build("test", null), []);
});

test("creates a single row for up to five reactions", async () => {
    const build = createHelper();
    const rows = await build("test", ["👍", "👎", "❤️"]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].components.length, 3);
    assert.ok(rows[0] instanceof Discord.ActionRowBuilder);
});

test("splits six reactions across two valid rows", async () => {
    const build = createHelper();
    const rows = await build("test", ["1", "2", "3", "4", "5", "6"]);
    assert.equal(rows.length, 2);
    assert.deepEqual(rows.map((row) => row.components.length), [5, 1]);
});

test("never creates more than Discord's 25-button component limit", async () => {
    const build = createHelper();
    const rows = await build("test", Array.from({ length: 30 }, (_, i) => String(i)));
    assert.equal(rows.length, 5);
    assert.deepEqual(rows.map((row) => row.components.length), [5, 5, 5, 5, 5]);
});

test("uses stable reaction button custom IDs", async () => {
    const build = createHelper();
    const rows = await build("test", ["🔥"]);
    assert.equal(rows[0].components[0].data.custom_id, "reaction_button-🔥");
    assert.equal(rows[0].components[0].data.style, Discord.ButtonStyle.Secondary);
});

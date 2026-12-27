const test = require("node:test");
const assert = require("node:assert/strict");
const safeWebhook = require("../src/utils/safeWebhook");

test("safe webhook forwards successful sends", async () => {
  const payload = { content: "test" };
  const expected = { id: "message-id" };
  let received;

  const wrapped = safeWebhook({
    async send(value) {
      received = value;
      return expected;
    },
  }, "TEST");

  assert.equal(await wrapped.send(payload), expected);
  assert.equal(received, payload);
});

test("safe webhook contains delivery failures", async () => {
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    const wrapped = safeWebhook({
      async send() {
        throw new Error("webhook offline");
      },
    }, "TEST");

    assert.equal(await wrapped.send({ content: "test" }), null);
  } finally {
    console.warn = originalWarn;
  }
});

test("safe webhook tolerates missing optional credentials", async () => {
  const wrapped = safeWebhook(null, "TEST");
  assert.equal(await wrapped.send({ content: "test" }), null);
});

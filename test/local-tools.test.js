const test = require("node:test");
const assert = require("node:assert/strict");
const local = require("../app/local-tools");
const { validate } = require("../app/commands");
const native = require("../app/driver-tools");

const now = new Date("2026-12-21T06:30:00Z");

test("get_time reads this computer's clock in a valid IANA timezone", () => {
  const tokyo = local.currentTime("Asia/Tokyo", now);
  assert.equal(tokyo.timezone, "Asia/Tokyo");
  assert.equal(tokyo.date, "2026-12-21");
  assert.equal(tokyo.time, "15:30:00");
  assert.equal(tokyo.weekday, "Monday");
  assert.equal(tokyo.iso, now.toISOString());
  const jakarta = local.currentTime("Asia/Jakarta", now);
  assert.equal(jakarta.time, "13:30:00");
});

test("get_time without a timezone uses the computer's zone", () => {
  const result = local.currentTime(undefined, now);
  assert.equal(
    result.timezone,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
});

test("An unknown timezone is an error, never a silent fallback", async () => {
  assert.throws(
    () => local.currentTime("Mars/Olympus", now),
    /Unknown timezone/,
  );
  const output = JSON.parse(
    await local.run({ action: "get_time", text: "Mars/Olympus" }),
  );
  assert.match(output.error, /Unknown timezone/);
});

test("Local tools plan as one validated read-only step", () => {
  const tools = native.base();
  for (const name of local.names) assert.ok(native.supports(tools, name));
  const steps = native.requested(tools, "get_time", {
    timezone: "Asia/Tokyo",
    extra: "dropped",
  });
  assert.deepEqual(steps, [{ action: "get_time", text: "Asia/Tokyo" }]);
  assert.deepEqual(validate(steps), steps);
  assert.ok(local.only(steps));
  assert.deepEqual(native.requested(tools, "active_app", {}), [
    { action: "active_app" },
  ]);
  assert.throws(() => validate([{ action: "read_clipboard", text: "x" }]));
  assert.throws(() => native.requested(tools, "get_time", { timezone: 5 }));
});

test("The desktop tool's action list stays unchanged", () => {
  const actions =
    native.base()[0].parameters.properties.steps.items.properties.action.enum;
  for (const name of local.names) assert.ok(!actions.includes(name));
});

test("The clipboard is read only after approval and is truncated", async () => {
  let asked = 0;
  const long = "a".repeat(local.maxClipboard + 10);
  const declined = JSON.parse(
    await local.run(
      { action: "read_clipboard" },
      { clipboard: () => long, approve: async () => (asked++, false) },
    ),
  );
  assert.match(declined.error, /declined/);
  assert.equal(asked, 1);
  const read = JSON.parse(
    await local.run(
      { action: "read_clipboard" },
      { clipboard: () => long, approve: async () => true },
    ),
  );
  assert.equal(read.text.length, local.maxClipboard);
  assert.equal(read.truncated, true);
});

test("active_app reports the focused app or a clear fallback", async () => {
  const app = JSON.parse(
    await local.run(
      { action: "active_app" },
      { activeWindow: () => ({ app: "Excel", title: "" }) },
    ),
  );
  assert.equal(app.app, "Excel");
  const unknown = JSON.parse(
    await local.run({ action: "active_app" }, { activeWindow: () => null }),
  );
  assert.match(unknown.error, /unknown/);
});

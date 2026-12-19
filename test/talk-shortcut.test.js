const test = require("node:test");
const assert = require("node:assert/strict");
const talkShortcut = require("../app/talk-shortcut");

test("Only an explicitly enabled talk shortcut starts voice and each release mutes once", () => {
  let key,
    tick,
    time = 0,
    held = true,
    allowed = false,
    events = [];
  const talk = talkShortcut({
    shortcuts: {
      register(name, fn) {
        assert.equal(name, "Control+Shift+Space");
        key = fn;
        return true;
      },
      unregister() {
        events.push("unregister");
      },
    },
    held: () => held,
    now: () => time,
    schedule: (fn) => {
      tick = fn;
      return 0;
    },
    cancel: (id) => assert.equal(id, 0),
    start() {
      if (!allowed) return false;
      events.push("down");
      return true;
    },
    end() {
      events.push("up");
    },
  });
  assert.equal(talk.registered, false);
  assert.equal(talk.enable(true), true);
  key();
  assert.deepEqual(events, []);
  allowed = true;
  key();
  key();
  tick();
  assert.deepEqual(events, ["down"]);
  held = false;
  tick();
  tick();
  key();
  assert.deepEqual(events, ["down", "up"]);
  held = true;
  key();
  time = 45001;
  tick();
  assert.deepEqual(events, ["down", "up", "down", "up"]);
  key();
  talk.enable(false);
  key();
  assert.deepEqual(events.slice(-3), ["down", "up", "unregister"]);
});
test("An unavailable talk chord stays off", () => {
  for (const held of [undefined, () => true]) {
    const talk = talkShortcut({
      held,
      shortcuts: {
        register() {
          return false;
        },
      },
    });
    assert.equal(talk.enable(true), false);
  }
});

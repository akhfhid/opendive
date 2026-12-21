const test = require("node:test");
const assert = require("node:assert/strict");
const { WakeListener, matches, phrase } = require("../app/wake-word");

test("The wake phrase must open the utterance", () => {
  assert.deepEqual(matches("Hai Dive, scroll down", "Hai Dive"), {
    rest: "scroll down",
  });
  assert.deepEqual(matches("hey dive", "Hai Dive"), { rest: "" });
  assert.deepEqual(matches("Hi, Dife.", "Hai Dive"), { rest: "" });
  assert.deepEqual(matches("eh, hai dive buka excel", "Hai Dive"), {
    rest: "buka excel",
  });
  assert.equal(
    matches("kemarin saya bilang hai dive ke dia", "Hai Dive"),
    null,
  );
  assert.equal(matches("", "Hai Dive"), null);
});

test("A custom phrase is cleaned and bounded", () => {
  assert.equal(phrase("  Oke   Komputer "), "Oke Komputer");
  assert.equal(phrase(""), "Hai Dive");
  assert.equal(phrase("!!!"), "Hai Dive");
  assert.equal(phrase(42), "Hai Dive");
  assert.equal(phrase("x".repeat(80)).length, 40);
  assert.deepEqual(matches("oke komputer tolong", "Oke Komputer"), {
    rest: "tolong",
  });
});

function block(level) {
  const data = Buffer.alloc(640);
  for (let i = 0; i < 320; i++)
    data.writeInt16LE(i % 2 ? level : -level, i * 2);
  return data;
}

test("Only a spoken utterance is sent to local recognition", async () => {
  const heard = [];
  let woke = null;
  const listener = new WakeListener({
    recognize: async (wav) => {
      heard.push(wav);
      return "Hai Dive scroll down";
    },
    onWake: (rest) => (woke = rest),
    wake: "Hai Dive",
  });
  for (let i = 0; i < 100; i++) listener.push(block(20));
  assert.equal(heard.length, 0);
  for (let i = 0; i < 20; i++) listener.push(block(9000));
  for (let i = 0; i < 25; i++) listener.push(block(20));
  await listener.pending;
  assert.equal(heard.length, 1);
  assert.match(heard[0], /^data:audio\/wav;base64,/);
  assert.equal(woke, "scroll down");
});

test("Other speech never starts a session", async () => {
  let woke = false;
  const listener = new WakeListener({
    recognize: async () => "rapat jam dua ya",
    onWake: () => (woke = true),
  });
  for (let i = 0; i < 20; i++) listener.push(block(9000));
  for (let i = 0; i < 25; i++) listener.push(block(20));
  await listener.pending;
  assert.equal(woke, false);
});

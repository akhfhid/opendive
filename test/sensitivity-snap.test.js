const test = require("node:test");
const assert = require("node:assert/strict");
const { near } = require("../app/controls/map");
const { SpeechOnset } = require("../app/speech");
const { google, router } = require("../app/gemini-wire");

const button = (name, left, top, w = 60, h = 30) => ({
  role: "button",
  name,
  left,
  top,
  w,
  h,
  x: Math.round(left + w / 2),
  y: Math.round(top + h / 2),
});

test("A click just above a lone button snaps to that button", () => {
  const add = button("Tambah user", 800, 100);
  assert.equal(near([add], 830, 90), add);
  assert.equal(near([add], 830, 110), add);
  assert.equal(near([add], 830, 60), null);
});

test("An ambiguous click near two controls is never moved", () => {
  const items = [button("Simpan", 100, 100), button("Batal", 100, 140)];
  assert.equal(near(items, 130, 135), null);
  assert.equal(near(items, 130, 115), items[0]);
});

function block(level, rate = 16000) {
  const samples = rate / 50;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++)
    data.writeInt16LE(i % 2 ? level : -level, i * 2);
  return data;
}

test("Low sensitivity needs longer, louder speech to interrupt", () => {
  const normal = new SpeechOnset();
  const low = new SpeechOnset("low");
  let normalHit = -1,
    lowHit = -1;
  for (let i = 0; i < 20; i++) {
    if (normal.push(block(600), 16000) && normalHit < 0) normalHit = i;
    if (low.push(block(600), 16000) && lowHit < 0) lowHit = i;
  }
  assert.equal(normalHit, 3);
  assert.equal(lowHit, -1);
  const loud = new SpeechOnset("low");
  let loudHit = -1;
  for (let i = 0; i < 20; i++)
    if (loud.push(block(5000), 16000) && loudHit < 0) loudHit = i;
  assert.equal(loudHit, 14);
});

test("Live services get a lower speech sensitivity only when asked", () => {
  const detection = (wire) =>
    wire.setup().setup.realtimeInputConfig.automaticActivityDetection;
  assert.equal(
    detection(google("k", "m", "", undefined)).startOfSpeechSensitivity,
    undefined,
  );
  assert.equal(
    detection(google("k", "m", "", undefined, "low")).startOfSpeechSensitivity,
    "START_SENSITIVITY_LOW",
  );
  const vad = (wire) => wire.setup().session.audio.input.turn_detection;
  assert.equal(vad(router("k", "m", "")).threshold, undefined);
  assert.equal(vad(router("k", "m", "", true, "low")).threshold, 0.7);
});

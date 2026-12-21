const test = require("node:test");
const assert = require("node:assert/strict");
const { AudioGate } = require("../app/audio-gate");

function block(level, samples = 480) {
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++)
    data.writeInt16LE(i % 2 ? level : -level, i * 2);
  return data;
}

test("A quiet idle session stops uploading and resumes with a pre-roll", () => {
  const gate = new AudioGate({ quietMs: 200, prerollMs: 100, onset: 3 });
  let sent = 0,
    closed = 0;
  for (let i = 0; i < 30; i++) {
    const r = gate.push(block(10));
    sent += r.blocks.length;
    if (r.closed) closed++;
  }
  assert.equal(closed, 1);
  assert.equal(sent, 10);
  assert.equal(gate.open, false);
  let opened;
  for (let i = 0; i < 3; i++) opened = gate.push(block(9000));
  assert.equal(opened.opened, true);
  assert.equal(opened.blocks.length, 5);
  assert.equal(gate.push(block(10)).blocks.length, 1);
});

test("An active turn always receives audio", () => {
  const gate = new AudioGate({ quietMs: 100 });
  for (let i = 0; i < 50; i++)
    assert.equal(gate.push(block(10), true).blocks.length, 1);
  assert.equal(gate.open, true);
});

test("A typed turn reopens a closed gate", () => {
  const gate = new AudioGate({ quietMs: 100 });
  for (let i = 0; i < 10; i++) gate.push(block(10));
  assert.equal(gate.open, false);
  const r = gate.push(block(10), true);
  assert.equal(r.opened, true);
  assert.equal(gate.open, true);
});

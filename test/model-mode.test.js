const test = require("node:test");
const assert = require("node:assert/strict");
const { modelMode } = require("../app/model-mode");
const mode = (provider, overrides = {}) =>
  modelMode({
    provider,
    driver: true,
    replies: true,
    known: true,
    voice: true,
    ...overrides,
  });
test("describe the selected model route independently from reply speech", () => {
  assert.match(
    mode("gemini", { live: true }),
    /Streaming microphone.*adaptive.*Live voice/,
  );
  assert.match(
    mode("chatgpt"),
    /Audio clips.*snapshots.*Cua tools.*System voice/,
  );
  assert.match(mode("chatgpt", { voice: false }), /Text only/);
  assert.match(mode("api"), /Streaming microphone.*snapshots.*Live voice/);
  assert.match(
    mode("custom", { known: false, whisper: true }),
    /Whisper transcript.*unverified.*Tool support unverified/,
  );
  assert.match(
    mode("ollama", { whisper: true, replies: false }),
    /Whisper transcript.*Local action plans.*Speech off/,
  );
  assert.match(mode("minicpm"), /Local screen.*Read-only/);
  assert.match(
    mode("vercel", { whisper: true, voice: false }),
    /Whisper unavailable/,
  );
  assert.match(mode("chatgpt", { bound: true }), /Selected window only/);
  assert.match(
    mode("api", {
      mic: "restricted",
      driver: false,
      screenAccess: "restricted",
    }),
    /blocked.*blocked.*unavailable/,
  );
});

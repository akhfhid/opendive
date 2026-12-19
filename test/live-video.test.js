const test = require("node:test");
const assert = require("node:assert/strict");
const { liveTurns } = require("../app/live-video");
const { answerOffer } = require("../app/live-offer");
const { saveConfig, readKey } = require("../app/providers");

test("Live requires an explicit key, never autostarts, and shares encrypted API storage", () => {
  const prefs = {
    provider: "chatgpt",
    model: "gpt-6.3-astra",
    preferences: "",
    liveVideo: true,
    localVoice: true,
    autoListen: true,
  };
  const storage = {
    isEncryptionAvailable: () => true,
    encryptString: (s) => Buffer.from(s),
    decryptString: (b) => b.toString(),
  };
  assert.throws(() => saveConfig({}, prefs, storage, {}), /key/);
  const saved = saveConfig({}, { ...prefs, liveKey: "example" }, storage, {});
  assert.equal(saved.autoListen, false);
  assert.equal(saved.localVoice, false);
  assert.equal(saved.liveKey, undefined);
  assert.equal(readKey("api", saved, storage, {}), "example");
  assert.equal(
    saveConfig(saved, { ...prefs, liveVideo: false }, storage, {}).liveVideo,
    false,
  );
  assert.throws(
    () =>
      saveConfig(
        {},
        { ...prefs, liveKey: "example" },
        { ...storage, isEncryptionAvailable: () => false },
        {},
      ),
    /key store/,
  );
});
test("Live delegates only fresh input once, keeps future words, routes results by ID", () => {
  const ran = [],
    sent = [];
  const { receive, reply } = liveTurns({
    send: (e) => sent.push(e),
    run: (...args) => ran.push(args),
    caption() {},
  });
  const input = (delta, start_ms) =>
    receive({
      type: "session.input_transcript.delta",
      delta,
      start_ms,
      end_ms: start_ms + 100,
    });
  const delegate = (id, offset_ms, target = "client") =>
    receive({
      type: "session.delegation.created",
      delegation: { id, target },
      offset_ms,
    });
  input("What is it?", 0);
  receive({ type: "session.output_transcript.delta", start_ms: 200 });
  input("Ouvre", 500);
  input(" le fichier", 700);
  input("Next", 1600);
  delegate("server", 1000, "responses");
  assert.deepEqual(ran, []);
  delegate("a", 1000);
  delegate("a", 2000);
  delegate("b", 1900);
  delegate("empty", 2400);
  input("stale", 2500);
  delegate("old", 10000);
  assert.deepEqual(ran, [
    ["a", "Ouvre le fichier"],
    ["b", "Next"],
  ]);
  reply("a", "Not confirmed");
  assert.deepEqual(
    sent.map((e) => e.delegation_id),
    ["empty", "old", "a"],
  );
  assert.equal(sent[2].content, "Not confirmed");
});
test("Live uses official SDK transport with no retries, returning only SDP and sanitizing errors", async () => {
  const signal = new AbortController().signal;
  const offer = "v=0\r\nm=video 9\r\nH264/90000";
  let request, options;
  class SDK {
    constructor(opts) {
      options = opts;
    }
    live = {
      create: async (data) => {
        request = data;
        return { transport: { type: "webrtc", sdp: "answer" } };
      },
    };
  }
  assert.equal(await answerOffer("example", offer, signal, SDK), "answer");
  assert.equal(options.maxRetries, 0);
  assert.equal(options.baseURL, "https://api.openai.com/v1");
  assert.deepEqual(request.session.delegation, { type: "client" });
  assert.equal(request.transport.sdp, offer);
  await assert.rejects(answerOffer("example", "bad", signal, SDK), /H.264/);
  class Bad {
    live = {
      create: async () => {
        throw Object.assign(Error("sensitive"), { status: 401 });
      },
    };
  }
  await assert.rejects(
    answerOffer("example", offer, signal, Bad),
    (e) => !e.message.includes("sensitive") && e.message.includes("401"),
  );
});

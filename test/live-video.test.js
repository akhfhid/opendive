const test = require("node:test");
const assert = require("node:assert/strict");
const { liveTurns, livePrompt } = require("../app/live-video");
const { answerOffer, liveResult } = require("../app/live-offer");
const { saveConfig, readKey } = require("../app/providers");

test("Live reports temporary Guide marks only for the completed delegation", () => {
  const turn = {
    guide: true,
    accepted: true,
    steps: [{ state: "Shown" }],
    message: "The result is 624.",
  };
  assert.equal(
    liveResult(turn),
    "Temporary Guide annotation sent. Document unchanged. The result is 624.",
  );
  for (const change of [
    { guide: false },
    { steps: undefined },
    { steps: [{ state: "Preview" }] },
    { steps: [] },
  ])
    assert.equal(liveResult({ ...turn, ...change }), turn.message);
  assert.equal(
    liveResult({ ...turn, accepted: false, notice: "Interrupted." }),
    "Not verified. Interrupted. The result is 624.",
  );
  assert.equal(liveResult({ accepted: true }), "No confirmed result.");
});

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

function duplex() {
  const calls = [],
    stops = [],
    events = [];
  const { receive, reply } = liveTurns({
    send: (event) => events.push(event),
    run: (...args) => calls.push(args),
    interrupt: (id) => stops.push(id),
    caption() {},
  });
  const speech = (role) => (start_ms, delta, event_id) =>
    receive({
      type: `session.${role}_transcript.delta`,
      start_ms,
      end_ms: start_ms + 100,
      delta,
      event_id,
    });
  return {
    calls,
    stops,
    events,
    reply,
    user: speech("input"),
    assistant: speech("output"),
    delegate: (offset_ms, id) =>
      receive({
        type: "session.delegation.created",
        delegation: { id, target: "client" },
        offset_ms,
      }),
  };
}
test("A spoken question and Live's answer ground a follow-up without becoming a command", () => {
  const t = duplex();
  t.user(0, "Which option is selected?");
  t.assistant(300, "The ");
  t.assistant(400, "green card.", "a");
  t.assistant(400, "green card.", "a");
  t.user(700, "Move that ");
  t.user(800, "to the right.", "b");
  t.user(800, "to the right.", "b");
  assert.deepEqual(t.calls, []);
  t.delegate(900, "move");
  const [[id, text, context]] = t.calls;
  assert.equal(id, "move");
  assert.equal(text, "Move that to the right.");
  assert.deepEqual(context, {
    user: "Which option is selected?",
    assistant: "The green card.",
    interrupted: false,
  });
  const prompt = livePrompt(text, context);
  assert.ok(prompt.includes(JSON.stringify(context)));
  assert.ok(prompt.endsWith(JSON.stringify(text)));
  assert.equal(livePrompt(text), text);
  assert.equal(livePrompt(text, { user: {} }), text);
});
test("New words cancel the exact pending action once; only a new delegation can replace it", () => {
  const t = duplex();
  t.user(0, "Déplace la carte à gauche.");
  t.delegate(300, "left");
  t.user(100, "late");
  t.user(350, " ");
  t.user(450, ".");
  t.assistant(600, "OK");
  assert.deepEqual(t.stops, []);
  t.user(800, "Non,");
  t.user(1000, " à droite.");
  t.delegate(1050, "left");
  t.reply("left", "Moved.");
  assert.deepEqual(t.stops, ["left"]);
  assert.equal(t.calls.length, 1);
  assert.equal(t.events.length, 1);
  assert.equal(t.events[0].type, "session.thinking.append");
  assert.equal(t.events[0].delegation_id, "left");
  t.delegate(1300, "right");
  t.delegate(1500, "right");
  t.reply("left", "Late result");
  t.reply("right", "Done");
  t.reply("right", "Duplicate");
  assert.equal(t.calls.length, 2);
  assert.deepEqual(t.calls[1].slice(0, 2), ["right", "Non, à droite."]);
  assert.equal(t.calls[1][2].interrupted, true);
  assert.equal(t.calls[1][2].user, t.calls[0][1]);
  assert.deepEqual(
    t.events.map((e) => e.delegation_id),
    ["left", "right"],
  );
  assert.equal(t.events[1].type, "session.commentary.append");
  t.user(1600, "Encore une question");
  assert.equal(t.stops.length, 1);
});
test("Overlapping output does not consume the opening words of a correction", () => {
  const t = duplex();
  t.user(0, "Move the first card");
  t.delegate(200, "first");
  t.assistant(300, "I'll move");
  t.user(350, "No,");
  t.assistant(450, " the first one");
  t.user(550, " the last one instead");
  t.delegate(700, "second");
  assert.deepEqual(t.stops, ["first"]);
  const [, correction, context] = t.calls[1];
  assert.equal(correction, "No, the last one instead");
  assert.equal(context.user, "Move the first card");
  assert.equal(context.interrupted, true);
});
test("No suffix of an oversized request is dispatched", () => {
  const t = duplex();
  t.user(0, "Never");
  for (let i = 1; i < 513; i++) t.user(i, " open");
  t.delegate(800, "long");
  assert.deepEqual(t.calls, []);
  t.user(1000, "Try this");
  t.delegate(1200, "next");
  assert.deepEqual(t.calls, [["next", "Try this"]]);
});
test("A delayed delegation cannot launch work superseded by newer speech", () => {
  const t = duplex();
  t.user(50, "Open the file");
  t.user(800, "待って");
  t.delegate(500, "old");
  assert.equal(t.calls.length, 0);
  assert.equal(t.events[0].type, "session.thinking.append");
  t.delegate(920, "new");
  assert.equal(t.calls.length, 1);
  assert.equal(t.calls[0][1], "待って");
  assert.equal(t.calls[0][2].interrupted, true);
});
test("The voice exchange expires and never crosses a session boundary", () => {
  const t = duplex();
  t.user(50, "Where am I?");
  t.assistant(400, "The project board.");
  const fresh = duplex();
  fresh.user(500, "Go");
  fresh.delegate(700, "new");
  assert.deepEqual(fresh.calls, [["new", "Go"]]);
  t.user(32000, "Scroll");
  t.delegate(32500, "later");
  assert.deepEqual(t.calls, [["later", "Scroll"]]);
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
  assert.deepEqual(request.session.client.data_channel.allowed_client_events, [
    "session.commentary.append",
    "session.thinking.append",
  ]);
  assert.equal(request.transport.sdp, offer);
  assert.match(request.session.instructions, /Delegate desktop actions/);
  await answerOffer("example", offer, signal, SDK, { guide: true });
  assert.match(request.session.instructions, /Guide mode/);
  assert.match(request.session.instructions, /point at controls/);
  assert.doesNotMatch(request.session.instructions, /Delegate desktop actions/);
  await answerOffer("example", offer, signal, SDK, { simulation: true });
  assert.match(request.session.instructions, /dry run/);
  assert.doesNotMatch(request.session.instructions, /Delegate desktop actions/);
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
test("Live visual references are single-use, cannot cross turns and survive capture failure", () => {
  let index = 0;
  const calls = [];
  const { receive, clearSample } = liveTurns({
    reference: () => {
      index++;
      if (index === 3) throw Error("unavailable");
      return "frame" + index;
    },
    send() {},
    caption() {},
    run: (...args) => calls.push(args),
  });
  const speak = (delta, start_ms) =>
    receive({
      type: "session.input_transcript.delta",
      delta,
      start_ms,
      end_ms: start_ms + 10,
    });
  const delegate = (id, offset_ms) =>
    receive({
      type: "session.delegation.created",
      delegation: { id, target: "client" },
      offset_ms,
    });
  speak("Which?", 1);
  receive({
    type: "session.output_transcript.delta",
    start_ms: 20,
    end_ms: 28,
    delta: "This one.",
  });
  speak("Click", 31);
  speak(" that", 48);
  delegate("a", 80);
  assert.equal(calls[0][3], "frame2");
  assert.equal(index, 2);
  speak("Again", 90);
  delegate("b", 110);
  assert.equal(calls[1][3], undefined);
  speak("new", 120);
  clearSample();
  delegate("c", 150);
  assert.equal(calls[2][3], undefined);
});

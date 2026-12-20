const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { disclosure } = require("../app/practice");

test("practice describes the selected live or local sharing path in English and French", () => {
  assert.match(
    disclosure("chatgpt", true, false),
    /GPT-Live.*Mute keeps video on/,
  );
  assert.match(disclosure("chatgpt", true, true), /OpenAI.*vidéo.*payante/);
  assert.match(disclosure("chatgpt", false, false), /ChatGPT/);
  assert.match(disclosure("routerlive", false, false), /OpenRouter and Google/);
  const model = "openai/gpt-realtime-2.1";
  assert.match(
    disclosure("routerlive", false, false, model),
    /OpenRouter and OpenAI/,
  );
  assert.match(
    disclosure("routerlive", false, true, model),
    /OpenRouter et OpenAI/,
  );
  assert.match(
    disclosure("routerlive", false, true, "google/gemini-live-1"),
    /OpenRouter et Google/,
  );
  assert.match(disclosure("gemini", false, true), /Google/);
  assert.match(disclosure("custom", false, true), /votre serveur/);
  assert.match(disclosure("ollama", false, false), /local model/);
});

// Only the practice controls and a virtual timer are present. No IPC,
// network, media or desktop access is available in this renderer.
function fixture() {
  const nodes = [];
  function node(tag = "div") {
    const item = {
      tag,
      dataset: {},
      children: [],
      append(child) {
        this.children.push(child);
      },
      replaceChildren() {
        this.children = [];
      },
      setAttribute(key, value) {
        this[key] = value;
      },
      click() {
        if (!this.disabled) this.onclick();
      },
      focus() {},
      showModal() {
        this.open = true;
      },
      close() {
        this.open = false;
        this.onclose();
      },
    };
    nodes.push(item);
    return item;
  }
  const ui = {
    practice: node(),
    tryPractice: node(),
    provider: { value: "chatgpt" },
    liveVideo: { checked: true },
  };
  let next;
  vm.runInNewContext(
    fs.readFileSync(require.resolve("../app/practice"), "utf8") +
      '\npracticeDemo.setup("en");',
    {
      $: (id) => ui[id],
      document: { createElement: node },
      setTimeout: (fn) => (next = fn),
      clearTimeout: () => {
        next = undefined;
      },
    },
  );
  ui.tryPractice.click();
  const get = (name) => nodes.find((item) => item.className === name);
  return {
    dialog: ui.practice,
    run: get("primary"),
    modes: get("practiceModes").children,
    controls: get("practiceControls").children,
    scene: get("practiceScene"),
    caption: get("practiceCaption"),
    advance() {
      assert.ok(next);
      next();
    },
    idle() {
      assert.equal(next, undefined);
    },
    escape() {
      ui.practice.onkeydown({
        key: "Escape",
        preventDefault() {},
        stopPropagation() {},
      });
    },
  };
}
test("Guide waits for the user's simulated clicks, including after a mode change", () => {
  const f = fixture();
  f.run.click();
  f.modes[3].click();
  f.idle();
  f.run.click();
  f.idle();
  assert.equal(f.scene.dataset.target, "field");
  f.controls[0].click();
  f.advance();
  f.idle();
  assert.equal(f.scene.dataset.target, "search");
  f.controls[1].click();
  assert.match(f.caption.textContent, /Mia Torres/);
});
test("Dry run never types, Stop and Escape cancel all pending practice steps", () => {
  const f = fixture();
  for (const mode of [0, 1, 2]) {
    f.modes[mode].click();
    f.run.click();
    f.advance();
    assert.equal(f.controls[0].textContent, mode === 0 ? "Name" : "Mia");
    f.advance();
    f.advance();
    f.idle();
    assert.match(f.caption.textContent, mode === 0 ? /No input/ : /Mia Torres/);
  }
  f.run.click();
  f.run.click();
  f.idle();
  f.run.click();
  f.escape();
  f.idle();
  assert.equal(f.dialog.open, true);
  f.escape();
  assert.equal(f.dialog.open, false);
});

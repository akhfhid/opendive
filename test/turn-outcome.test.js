const test = require("node:test");
const assert = require("node:assert/strict");
const { guideFor } = require("../app/cua-actions");
const { instructions } = require("../app/realtime");
const workspace = require("../app/workspace");
const { turnOutcome } = require("../app/turn-result");

test("routine approval guidance is consistent in a window and on the desktop", () => {
  const target = { pid: 12, window_id: 34 };
  for (const mode of [
    undefined,
    "all",
    "clicks",
    "matters",
    "never",
    "automatic",
  ]) {
    const bound = workspace.instructions(target, mode);
    assert.match(bound, /Background window only/);
    assert.doesNotMatch(bound, /visible foreground/);
    for (const text of [bound, guideFor(mode)]) {
      assert.equal(text.includes("without asking again"), mode === "automatic");
    }
  }
  assert.doesNotMatch(instructions, /committing changes/);
  assert.match(instructions, /purchasing/);
  assert.match(instructions, /explicit confirmation/);
  assert.match(instructions, /Never enter credentials/);
});

test("ending a model response is not proof of goal completion", () => {
  for (const provider of [
    "chatgpt",
    "api",
    "gemini",
    "routerlive",
    "custom",
    "ollama",
    "openrouter",
    "studio",
    "minicpm",
    "deepseek",
    "trustedrouter",
    "vercel",
  ]) {
    const task = {
      provider,
      steps: [
        {
          action: "run_steps",
          state: "Sent",
          sequence: { sent: 1, total: 1, checked: false },
        },
        { action: "get_window_state", state: "Sent" },
      ],
    };
    assert.equal(turnOutcome(task, false).status, "Reply received");
    assert.equal(
      turnOutcome({ ...task, steps: [] }, false).status,
      "Reply received",
    );
    assert.equal(
      turnOutcome(
        { ...task, steps: [{ action: "verify_state", state: "Verified" }] },
        false,
      ).status,
      "Reply received",
    );
    for (const state of ["Dispatching", "Unconfirmed", "Sent"]) {
      const steps = [
        { action: "verify_state", state: "Verified" },
        { action: "run_steps", state },
        { action: "get_window_state", state: "Sent" },
      ];
      assert.equal(
        turnOutcome({ ...task, steps }, false).status,
        "Check result",
      );
    }
    assert.equal(turnOutcome(task, false, "Check result").accepted, false);
    for (const result of [
      turnOutcome(task, true),
      turnOutcome({ ...task, remaining: ["click"] }, false),
      turnOutcome(
        { ...task, steps: [{ action: "verify_state", state: "Unconfirmed" }] },
        false,
      ),
    ]) {
      assert.equal(result.status, "Check result");
      assert.equal(result.accepted, false);
    }
  }
  assert.equal(
    turnOutcome({ provider: "local", steps: [] }, false).status,
    "Finished",
  );
});

/* Only poll the specific talk chord during a press already delivered by
 * Electron. Release is fail-closed, including lost modifier permissions. */
function talkShortcut({
  shortcuts,
  held,
  start,
  end,
  schedule = setInterval,
  cancel = clearInterval,
  now = Date.now,
}) {
  const name = "Control+Shift+Space";
  let registered = false,
    timer,
    deadline;
  function release() {
    if (timer === undefined) return;
    cancel(timer);
    timer = undefined;
    end();
  }
  function down() {
    if (!registered || timer !== undefined || !held() || !start()) return;
    deadline = now() + 45000;
    timer = schedule(() => {
      if (now() >= deadline || !held()) release();
    }, 32);
  }
  function enable(enabled) {
    if (!enabled) {
      release();
      if (registered) shortcuts.unregister(name);
      registered = false;
    } else if (!registered && held) {
      try {
        registered = shortcuts.register(name, down);
      } catch {
        registered = false;
      }
    }
    return registered;
  }
  return {
    enable,
    release,
    get registered() {
      return registered;
    },
  };
}
module.exports = talkShortcut;

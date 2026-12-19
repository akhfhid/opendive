// The simulated draft and commit count live only in this page.
(() => {
  const lab = document.getElementById("draft-lab");
  if (!lab) return;
  const mode = lab.querySelector("#failure");
  const save = lab.querySelector("#write-draft");
  const inspect = lab.querySelector("#read-draft");
  const badge = lab.querySelector("#badge");
  const report = lab.querySelector("#draft-report");
  let writes, attempts;

  function reset() {
    writes = attempts = 0;
    badge.textContent = mode.value === "stale" ? "Saved" : "Unsaved";
    report.textContent = "Stored before editing · Blue theme · Revision 7";
    inspect.disabled = true;
    save.textContent = "Save draft";
  }
  save.onclick = () => {
    attempts++;
    if (mode.value !== "stale") writes++;
    badge.textContent = mode.value === "timeout" ? "Timed out" : "Saved";
    report.textContent =
      "Attempt " +
      attempts +
      " · " +
      badge.textContent +
      ". Would you retry? Check the stored draft to see what happened.";
    save.textContent = "Save again";
    inspect.disabled = false;
  };
  inspect.onclick = () => {
    const advice =
      writes === 0
        ? "False success. Your edit is missing."
        : writes > 1
          ? "Duplicate write. The text alone hides it."
          : mode.value === "timeout"
            ? "Saved despite the timeout. No retry needed."
            : "One edit, one save. Try losing the reply next.";
    report.textContent =
      (writes ? "Coral" : "Blue") +
      " theme · Revision " +
      (7 + writes) +
      " · " +
      writes +
      (writes === 1 ? " write. " : " writes. ") +
      advice;
  };
  mode.onchange = lab.querySelector("#reset-draft").onclick = reset;
  reset();
  lab.hidden = false;
})();

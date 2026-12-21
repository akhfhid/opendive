// Wake word standby. The microphone stays on this computer: blocks go only to
// the main process, which checks short utterances with local Whisper.
let standby = null;
async function startStandby() {
  if (standby || voice || busy || !prefs?.wakeWord || prefs?.wayland) return;
  if (!prefs?.onboarded) return;
  const token = {};
  standby = token;
  let mic, context;
  const cleanup = () => {
    mic?.getTracks().forEach((t) => t.stop());
    context?.close().catch(() => {});
  };
  try {
    mic = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
    if (standby !== token) return cleanup();
    context = new AudioContext({ sampleRate: 16000 });
    await context.audioWorklet.addModule("audio.js");
    if (standby !== token) return cleanup();
    const node = new AudioWorkletNode(context, "pcm");
    context
      .createMediaStreamSource(mic)
      .connect(node)
      .connect(context.destination);
    node.port.onmessage = (e) => {
      if (standby === token && !voice) dive.send("wakeAudio", e.data);
    };
    mic.getAudioTracks()[0].onended = () => {
      if (standby === token) stopStandby();
    };
    token.stop = cleanup;
    $("sun").dataset.standby = "on";
    await context.resume();
  } catch {
    cleanup();
    if (standby === token) standby = null;
  }
}
function stopStandby() {
  const current = standby;
  standby = null;
  current?.stop?.();
  delete $("sun").dataset.standby;
}

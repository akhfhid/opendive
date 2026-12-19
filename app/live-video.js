// https://developers.openai.com/api/docs/guides/live-delegation
// Never run fragments or replay a request when a delegation arrives twice.
function liveTurns({ send, run, caption }) {
  const seen = new Set();
  let parts = [],
    last = -1;
  function reply(id, text) {
    send({
      type: "session.commentary.append",
      event_id: crypto.randomUUID(),
      delegation_id: id,
      content: Array.from(text).slice(0, 320).join(""),
    });
  }
  function receive(e) {
    // Drop answered questions before a later request for an action.
    if (
      e.type === "session.output_transcript.delta" &&
      Number.isFinite(e.start_ms)
    ) {
      parts = parts.filter((p) => p.end_ms > e.start_ms);
    }
    if (
      e.type === "session.input_transcript.delta" &&
      typeof e.delta === "string" &&
      Number.isFinite(e.start_ms) &&
      Number.isFinite(e.end_ms) &&
      e.start_ms > last
    ) {
      parts.push(e);
      parts = parts.slice(-256);
      caption(
        parts
          .map((p) => p.delta)
          .join("")
          .slice(-220),
      );
    }
    if (
      e.type !== "session.delegation.created" ||
      e.delegation?.target !== "client"
    )
      return;
    const { id } = e.delegation;
    if (!id || seen.has(id) || !Number.isFinite(e.offset_ms)) return;
    seen.add(id);
    if (e.offset_ms <= last) return;
    const turn = parts.filter(
      (p) => p.start_ms <= e.offset_ms && p.start_ms >= e.offset_ms - 30000,
    );
    last = e.offset_ms;
    parts = parts.filter((p) => p.start_ms > last);
    const text = turn
      .map((p) => p.delta)
      .join("")
      .trim();
    if (!text || turn.at(-1).end_ms < last - 5000)
      return reply(id, "I missed the request. Please repeat it.");
    run(id, text);
  }
  return { receive, reply };
}

function liveVideo({ offer, run, caption, fail, ready }) {
  const peer = new RTCPeerConnection();
  const output = new Audio();
  const data = peer.createDataChannel("oai-events");
  let closed = false,
    started = false,
    timer,
    iceCancel;
  const turns = liveTurns({
    send: (event) => {
      if (started && data.readyState === "open")
        data.send(JSON.stringify(event));
    },
    run,
    caption,
  });
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    iceCancel?.();
    output.pause();
    output.srcObject = null;
    data.close();
    peer.close();
  }
  function lost() {
    if (closed) return;
    close();
    fail();
  }
  peer.onconnectionstatechange = () => {
    if (peer.connectionState === "failed") lost();
  };
  peer.ontrack = ({ track }) => {
    if (closed || track.kind !== "audio") return;
    output.srcObject = new MediaStream([track]);
    output.play().catch(lost);
  };
  data.onclose = data.onerror = lost;
  data.onmessage = ({ data }) => {
    if (closed) return;
    let e;
    try {
      e = JSON.parse(data);
    } catch {
      return lost();
    }
    if (e.type === "session.started") {
      started = true;
      clearTimeout(timer);
      ready();
    } else if (e.type === "error" && e.error?.code === "missing_scope") {
      // Scoped Live keys may omit optional Responses history compaction.
      // The service continues in the current window. Startup still has a deadline.
      return;
    } else if (e.type === "error" || e.type === "session.closed") lost();
    else if (started) turns.receive(e);
  };
  async function start(mic, screen) {
    timer = setTimeout(lost, 40000);
    peer.addTrack(mic);
    const video = peer.addTransceiver("video", { direction: "sendonly" });
    await video.sender.replaceTrack(screen);
    if (closed) return;
    await peer.setLocalDescription(await peer.createOffer());
    if (closed) return;
    if (peer.iceGatheringState !== "complete")
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(Error("Network unavailable for GPT-Live.")),
          10000,
        );
        iceCancel = () => {
          clearTimeout(timeout);
          peer.onicegatheringstatechange = null;
          resolve();
        };
        peer.onicegatheringstatechange = () => {
          if (peer.iceGatheringState === "complete") iceCancel();
        };
      });
    if (closed) return;
    const sdp = await offer(peer.localDescription.sdp);
    if (!closed) await peer.setRemoteDescription({ type: "answer", sdp });
  }
  return { start, close, reply: turns.reply };
}
if (typeof module !== "undefined") module.exports = { liveTurns, liveVideo };

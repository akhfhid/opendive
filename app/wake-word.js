// Standby listening. The microphone stays local: each short utterance goes
// to the local Whisper server only, and a session starts on the wake phrase.
const { NoiseFloor, wave } = require("./speech");
const defaultPhrase = "Hai Dive";
function phrase(value) {
  if (typeof value !== "string") return defaultPhrase;
  const clean = value.replace(/\s+/g, " ").trim().slice(0, 40);
  return /[\p{L}\p{N}]/u.test(clean) ? clean : defaultPhrase;
}
const words = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j];
      row[j] = Math.min(
        row[j] + 1,
        row[j - 1] + 1,
        previous + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      previous = current;
    }
  }
  return row[b.length];
}
// Whisper spells a short greeting several ways ("hi", "hey", "hai").
const greetings = ["hai", "hi", "hey", "hay", "hei", "oke", "ok", "okay"];
function same(heard, expected) {
  if (heard === expected) return true;
  if (greetings.includes(heard) && greetings.includes(expected)) return true;
  return expected.length > 3 && distance(heard, expected) <= 1;
}
// The phrase must open the utterance. A phrase mentioned mid-sentence in a
// meeting or a video is not a request to start listening.
function matches(transcript, wake = defaultPhrase) {
  const heard = words(String(transcript || ""));
  const expected = words(phrase(wake));
  if (!expected.length || heard.length < expected.length) return null;
  for (
    let start = 0;
    start <= Math.min(1, heard.length - expected.length);
    start++
  )
    if (expected.every((w, i) => same(heard[start + i], w)))
      return { rest: heard.slice(start + expected.length).join(" ") };
  return null;
}
const blockMs = 20;
class WakeListener {
  constructor({ recognize, onWake, wake, rate = 16000 } = {}) {
    this.recognize = recognize;
    this.onWake = onWake;
    this.wake = wake;
    this.rate = rate;
    this.floor = new NoiseFloor();
    this.reset();
  }
  reset() {
    this.preroll = [];
    this.blocks = [];
    this.loud = 0;
    this.quiet = 0;
    this.recording = false;
  }
  // 20 ms mono PCM16 blocks. Recognition runs one utterance at a time.
  push(data) {
    if (data.length !== (this.rate / 1000) * blockMs * 2) return;
    const loud = this.floor.loud(data);
    if (!this.recording) {
      this.preroll.push(data);
      if (this.preroll.length > 15) this.preroll.shift();
      this.loud = loud ? this.loud + 1 : 0;
      if (this.loud >= 3 && !this.pending) {
        this.recording = true;
        this.blocks = [...this.preroll];
        this.quiet = 0;
      }
      return;
    }
    this.blocks.push(data);
    this.quiet = loud ? 0 : this.quiet + 1;
    // End after half a second of quiet or three seconds of speech.
    if (this.quiet >= 25 || this.blocks.length >= 150) this.finish();
  }
  finish() {
    const pcm = Buffer.concat(this.blocks);
    this.reset();
    if (!this.recognize) return;
    this.pending = Promise.resolve()
      .then(() => this.recognize(wave(pcm, this.rate)))
      .then((text) => {
        const hit = matches(text, this.wake);
        if (hit) this.onWake?.(hit.rest);
      })
      .catch(() => {})
      .finally(() => {
        this.pending = null;
      });
    return this.pending;
  }
}
module.exports = { WakeListener, matches, phrase, defaultPhrase };

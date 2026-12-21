// Stop uploading a live microphone during long quiet periods. The upload
// resumes on speech with a short pre-roll, so the first word is kept.
// Only an idle session is gated; an active turn always receives audio.
const { NoiseFloor } = require("./speech");
const blockMs = 20;
class AudioGate {
  constructor({ quietMs = 3000, prerollMs = 300, onset = 3 } = {}) {
    this.floor = new NoiseFloor();
    this.quietBlocks = Math.ceil(quietMs / blockMs);
    this.prerollBlocks = Math.ceil(prerollMs / blockMs);
    this.onsetBlocks = onset;
    this.reset();
  }
  reset() {
    this.open = true;
    this.silent = 0;
    this.loud = 0;
    this.preroll = [];
  }
  // Returns the blocks to upload now, oldest first. An empty list means the
  // block was held back. `closed` is true once, when the gate shuts.
  push(data, active = false) {
    const loud = this.floor.loud(data);
    if (this.open) {
      this.silent = loud || active ? 0 : this.silent + 1;
      if (this.silent >= this.quietBlocks) {
        this.open = false;
        this.loud = 0;
        this.preroll = [];
        return { blocks: [data], closed: true };
      }
      return { blocks: [data], closed: false };
    }
    this.preroll.push(data);
    if (this.preroll.length > this.prerollBlocks) this.preroll.shift();
    this.loud = loud ? this.loud + 1 : 0;
    // A turn started elsewhere (typed request) also reopens the upload.
    if (this.loud >= this.onsetBlocks || active) {
      const blocks = this.preroll;
      this.reset();
      return { blocks, opened: true };
    }
    return { blocks: [] };
  }
}
module.exports = { AudioGate, blockMs };

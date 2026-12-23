import type { FrameSet } from "@/types";

export type Decoded = ImageBitmap | HTMLImageElement;

const MAX_REQUESTS = 6;
/** Every n-th frame is fetched first, so a fast first scroll never waits for a missing stretch. */
const COARSE = 6;

/**
 * Loads one sequence. Compressed frames are fetched nearest-first and kept;
 * decoded frames exist only in a small window around the playhead.
 */
export class FrameStore {
  private blobs = new Map<number, Blob>();
  private decoded = new Map<number, Decoded>();
  private pending = new Set<number>();
  private decoding = new Set<number>();
  private failed = new Set<number>();
  private abort = new AbortController();
  private target = 0;

  constructor(
    private set: FrameSet,
    private ahead: number,
    private behind: number,
    private onFrame: () => void,
  ) {}

  get count() {
    return this.set.frameCount;
  }

  seek(index: number) {
    this.target = index;
    this.prune();
    this.decodeWindow();
    this.fetchNext();
  }

  /** The two decoded frames on either side of a fractional position, and the mix between them. */
  around(exact: number): { from: Decoded; to: Decoded; blend: number } | null {
    let low = Math.floor(exact);
    let high = low + 1;
    while (low >= 0 && !this.decoded.has(low)) low--;
    while (high < this.count && !this.decoded.has(high)) high++;
    const from = this.decoded.get(low);
    const to = this.decoded.get(high);
    if (from && to && high - low <= COARSE) return { from, to, blend: (exact - low) / (high - low) };
    const only = this.nearest(Math.round(exact));
    return only && { from: only, to: only, blend: 0 };
  }

  /** The exact frame, or the closest one that is already decoded. */
  nearest(index: number): Decoded | null {
    for (let d = 0; d < this.count; d++) {
      const hit = this.decoded.get(index - d) ?? this.decoded.get(index + d);
      if (hit) return hit;
    }
    return null;
  }

  dispose() {
    this.abort.abort();
    this.decoded.forEach(release);
    this.decoded.clear();
    this.blobs.clear();
  }

  private inWindow(index: number) {
    return index >= this.target - this.behind && index <= this.target + this.ahead;
  }

  private prune() {
    const keep = this.nearest(this.target);
    this.decoded.forEach((frame, index) => {
      if (this.inWindow(index) || frame === keep) return;
      release(frame);
      this.decoded.delete(index);
    });
  }

  private decodeWindow() {
    for (let i = Math.max(0, this.target - this.behind); i <= Math.min(this.count - 1, this.target + this.ahead); i++) {
      const blob = this.blobs.get(i);
      if (blob) void this.decode(i, blob);
    }
  }

  private async decode(index: number, blob: Blob) {
    if (this.decoded.has(index) || this.decoding.has(index)) return;
    this.decoding.add(index);
    try {
      const frame = await decodeBlob(blob);
      if (this.abort.signal.aborted || !this.inWindow(index)) release(frame);
      else {
        this.decoded.set(index, frame);
        this.onFrame();
      }
    } catch {
      this.failed.add(index);
      this.blobs.delete(index);
    } finally {
      this.decoding.delete(index);
    }
  }

  private nextMissing(): number | null {
    for (const step of [COARSE, 1]) for (let d = 0; d < this.count; d++) {
      for (const i of [this.target + d, this.target - d]) {
        if (i < 0 || i >= this.count || i % step) continue;
        if (!this.blobs.has(i) && !this.pending.has(i) && !this.failed.has(i)) return i;
      }
    }
    return null;
  }

  private fetchNext() {
    while (this.pending.size < MAX_REQUESTS && !this.abort.signal.aborted) {
      const index = this.nextMissing();
      if (index === null) return;
      this.pending.add(index);
      // Browsers keep frames for a day: the size in the address makes replaced footage load at once.
      fetch(`${this.set.basePath}/${this.set.files[index]}?v=${this.set.totalBytes}`, { signal: this.abort.signal })
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.blob();
        })
        .then((blob) => {
          this.blobs.set(index, blob);
          if (this.inWindow(index)) void this.decode(index, blob);
        })
        .catch(() => this.failed.add(index))
        .finally(() => {
          this.pending.delete(index);
          this.fetchNext();
        });
    }
  }
}

function release(frame: Decoded) {
  if ("close" in frame) frame.close();
}

async function decodeBlob(blob: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") return createImageBitmap(blob);
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  try {
    await image.decode();
  } finally {
    URL.revokeObjectURL(image.src);
  }
  return image;
}

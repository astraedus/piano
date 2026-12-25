import { describe, it, expect, beforeEach, vi } from "vitest";

// Browsers start an AudioContext "suspended" unless it is created/resumed inside a
// user tap, and Safari loses the tap once an await has passed (e.g. downloading
// Tone). These tests pin that the shared context is made and resumed SYNCHRONOUSLY
// in the tap, and that Tone is pointed at it instead of making its own.
const { setContextSpy, startSpy } = vi.hoisted(() => ({ setContextSpy: vi.fn(), startSpy: vi.fn() }));
vi.mock("tone", () => ({
  setContext: (...a: unknown[]) => setContextSpy(...a),
  getContext: () => ({ state: "running" }),
  start: () => startSpy(),
  now: () => 0,
}));

class FakeCtx {
  static made: FakeCtx[] = [];
  state: "suspended" | "running" | "closed" = "suspended";
  resume = vi.fn(async () => { this.state = "running"; });
  constructor() { FakeCtx.made.push(this); }
}

beforeEach(() => {
  vi.resetModules();
  FakeCtx.made = [];
  setContextSpy.mockClear();
  (window as unknown as { AudioContext: unknown }).AudioContext = FakeCtx;
});

describe("audio unlock", () => {
  it("ensureAudio creates and resumes the context before its first await", async () => {
    const { ensureAudio } = await import("./audio");
    const p = ensureAudio(); // not awaited: only the synchronous part has run
    expect(FakeCtx.made).toHaveLength(1);
    expect(FakeCtx.made[0].resume).toHaveBeenCalledTimes(1);
    await p;
  });

  it("binds Tone to the same shared context, once", async () => {
    const { ensureAudio } = await import("./audio");
    await ensureAudio();
    await ensureAudio();
    expect(setContextSpy).toHaveBeenCalledTimes(1);
    expect(setContextSpy.mock.calls[0][0]).toBe(FakeCtx.made[0]);
    expect(FakeCtx.made).toHaveLength(1);
  });

  it("unlockAudio reuses one context and resumes it only while not running", async () => {
    const { unlockAudio } = await import("./audio");
    const a = unlockAudio();
    await Promise.resolve();
    const b = unlockAudio();
    expect(a).toBe(b);
    expect(FakeCtx.made).toHaveLength(1);
    expect(FakeCtx.made[0].resume).toHaveBeenCalledTimes(1);
  });

  it("returns null where Web Audio does not exist", async () => {
    delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    const { unlockAudio } = await import("./audio");
    expect(unlockAudio()).toBeNull();
  });
});

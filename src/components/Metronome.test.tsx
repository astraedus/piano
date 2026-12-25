import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";

// The metronome used to build its AudioContext on MOUNT (no tap), which browsers
// start suspended and it never resumed, so Start could be silent. Pin: nothing
// audio happens on mount; the first Start tap creates + resumes the context
// synchronously and the click sounds through it.
const loaded = vi.hoisted(() => ({ tone: false }));
vi.mock("tone", () => {
  loaded.tone = true;
  return { setContext() {}, getContext: () => ({ state: "running" }), start: async () => {}, now: () => 0 };
});

class FakeCtx {
  static made: FakeCtx[] = [];
  static oscStarts = 0;
  state: "suspended" | "running" | "closed" = "suspended";
  currentTime = 0;
  destination = {};
  resume = vi.fn(async () => { this.state = "running"; });
  close = vi.fn(async () => { this.state = "closed"; });
  constructor() { FakeCtx.made.push(this); }
  createOscillator() {
    return { frequency: { setValueAtTime() {} }, connect: (n: unknown) => n, start: () => { FakeCtx.oscStarts++; }, stop() {} };
  }
  createGain() {
    const g = { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (n: unknown) => n };
    return g;
  }
}

beforeEach(() => {
  vi.resetModules();
  FakeCtx.made = [];
  FakeCtx.oscStarts = 0;
  loaded.tone = false;
  (window as unknown as { AudioContext: unknown }).AudioContext = FakeCtx;
});

describe("Metronome audio", () => {
  it("makes no AudioContext and downloads no Tone on mount", async () => {
    const { Metronome } = await import("./Metronome");
    render(<Metronome />);
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(FakeCtx.made).toHaveLength(0);
    expect(loaded.tone).toBe(false);
  });

  it("the Start tap creates and resumes the context inside the tap, and clicks through it", async () => {
    const { Metronome } = await import("./Metronome");
    render(<Metronome />);
    fireEvent.click(screen.getByRole("button", { name: "Metronome" }));
    expect(FakeCtx.made).toHaveLength(1);
    expect(FakeCtx.made[0].resume).toHaveBeenCalled();
    expect(FakeCtx.oscStarts).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    fireEvent.click(screen.getByRole("button", { name: "Metronome" }));
    expect(FakeCtx.made).toHaveLength(1); // one shared context, not one per Start
  });
});

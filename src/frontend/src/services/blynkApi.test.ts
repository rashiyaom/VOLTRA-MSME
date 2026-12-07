import { afterEach, describe, expect, it, vi } from "vitest";
import { BlynkApiClient } from "./esp32Api";
describe("Blynk reliability", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it("retains V2 when firmware lacks relay feedback", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ v0: ["0.1"], v1: ["230"], v2: ["0.5"] }),
        }),
    );
    expect(await new BlynkApiClient("test").fetchTelemetry()).toEqual({
      current: 0.1,
      voltage: 230,
      load2: 0.5,
      relay1: undefined,
      relay2: undefined,
    });
  });
  it("rejects invalid telemetry instead of publishing zero measurements", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ v0: "bad", v1: 230 }) }),
    );
    expect(await new BlynkApiClient("test").fetchTelemetry()).toBeNull();
  });
  it("does not publish cached readings from an offline device", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, text: async () => "false" }));
    const client = new BlynkApiClient("test"),
      read = vi.fn(),
      status = vi.fn();
    client.startPolling(read, undefined, 2000, status);
    await vi.advanceTimersByTimeAsync(1);
    expect(status).toHaveBeenCalledWith(false);
    expect(read).not.toHaveBeenCalled();
    client.stopPolling();
  });
});

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { register } from "./instrumentation";

const fetchMock = vi.fn(async () => new Response("ok"));
beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("BETTER_AUTH_URL", "https://crm.example.com");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("pings the public site on Render more often than its 15 minute sleep limit", () => {
  vi.stubEnv("RENDER", "true");
  register();
  vi.advanceTimersByTime(14 * 60_000);
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(new URL("https://crm.example.com/login"), expect.anything());
});

it("does nothing anywhere else", () => {
  vi.stubEnv("RENDER", undefined);
  register();
  vi.advanceTimersByTime(60 * 60_000);
  expect(fetchMock).not.toHaveBeenCalled();
});

// FLOC-2680: the web app and marketing links follow the build's environment; production stays exactly as before.
import { afterEach, describe, expect, it, vi } from "vitest";

const load = async (env: Record<string, string>) => {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("./urls");
};

afterEach(() => vi.unstubAllEnvs());

describe("links that leave the events site", () => {
  it("production keeps web.flockngo.com/login and new.flockngo.com", async () => {
    const urls = await load({ VITE_REDIRECT_URL: "https://web.flockngo.com", VITE_MARKETING_URL: "" });
    expect(urls.LOGIN_URL).toBe("https://web.flockngo.com/login");
    expect(urls.MARKETING_URL).toBe("https://new.flockngo.com");
  });

  it("the dev build sends sign-in to the dev web app, not production", async () => {
    const urls = await load({ VITE_REDIRECT_URL: "https://dev.flockngo.com" });
    expect(urls.LOGIN_URL).toBe("https://dev.flockngo.com/login");
  });

  it("the marketing site can be set per environment", async () => {
    const urls = await load({ VITE_REDIRECT_URL: "https://dev.flockngo.com", VITE_MARKETING_URL: "https://marketing-dev.example.com/" });
    expect(urls.MARKETING_URL).toBe("https://marketing-dev.example.com");
  });
});

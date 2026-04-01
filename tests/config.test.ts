import { describe, it, expect, beforeEach } from "vitest";

describe("config", () => {
  beforeEach(() => {
    delete process.env["PORT"];
    delete process.env["NODE_ENV"];
  });

  it("uses default values when env vars are not set", async () => {
    const { config } = await import("../src/config.js");
    expect(config.app.port).toBe(3000);
    expect(config.app.env).toBe("development");
  });

  it("has required auth config shape", async () => {
    const { config } = await import("../src/config.js");
    expect(config.auth).toHaveProperty("jwtSecret");
    expect(config.auth).toHaveProperty("jwtExpiresIn");
    expect(config.auth).toHaveProperty("refreshTokenExpiresIn");
  });

  it("parses CORS origins as array", async () => {
    const { config } = await import("../src/config.js");
    expect(Array.isArray(config.cors.origins)).toBe(true);
  });
});

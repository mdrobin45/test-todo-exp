import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Request, Response, NextFunction } from "express";
import { AuthError, ForbiddenError } from "../../src/utils/errors.js";

// We need to mock both services before importing the middleware
vi.mock("../../src/services/authService.js", () => ({
  authService: {
    verifyAccessToken: vi.fn(),
  },
}));

vi.mock("../../src/services/apiTokenService.js", () => ({
  apiTokenService: {
    verify: vi.fn(),
  },
}));

const { authService } = await import("../../src/services/authService.js");
const { apiTokenService } = await import("../../src/services/apiTokenService.js");
const { requireAuth, requireRole } = await import("../../src/middleware/auth.js");

function makeReq(authHeader?: string): Request {
  return { headers: { authorization: authHeader } } as unknown as Request;
}

function makeRes(): Response {
  return {} as Response;
}

function captureNext(): { next: NextFunction; error: () => unknown } {
  let captured: unknown;
  const next = vi.fn((err?: unknown) => { captured = err; }) as NextFunction;
  return { next, error: () => captured };
}

describe("requireAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls next with AuthError when no Authorization header", async () => {
    const { next, error } = captureNext();
    await requireAuth(makeReq(), makeRes(), next);
    expect(error()).toBeInstanceOf(AuthError);
  });

  it("calls next with AuthError for malformed header", async () => {
    const { next, error } = captureNext();
    await requireAuth(makeReq("Basic xyz"), makeRes(), next);
    expect(error()).toBeInstanceOf(AuthError);
  });

  it("verifies JWT token and sets req.user", async () => {
    const payload = { sub: "user-1", email: "a@b.com", role: "user" };
    vi.mocked(authService.verifyAccessToken).mockReturnValue(payload);

    const req = makeReq("Bearer valid.jwt.token");
    const { next, error } = captureNext();
    await requireAuth(req, makeRes(), next);

    expect(authService.verifyAccessToken).toHaveBeenCalledWith("valid.jwt.token");
    expect(req.user).toEqual(payload);
    expect(error()).toBeUndefined();
  });

  it("verifies API token and sets req.user when token starts with sk_", async () => {
    vi.mocked(apiTokenService.verify).mockResolvedValue({
      userId: "user-2",
      tokenId: "token-id",
      role: "admin",
    });

    const req = makeReq("Bearer sk_abc123");
    const { next, error } = captureNext();
    await requireAuth(req, makeRes(), next);

    expect(apiTokenService.verify).toHaveBeenCalledWith("sk_abc123");
    expect(req.user?.sub).toBe("user-2");
    expect(req.user?.role).toBe("admin");
    expect(error()).toBeUndefined();
  });

  it("forwards AuthError from verifyAccessToken", async () => {
    vi.mocked(authService.verifyAccessToken).mockImplementation(() => {
      throw new AuthError("expired");
    });

    const { next, error } = captureNext();
    await requireAuth(makeReq("Bearer expired.token"), makeRes(), next);
    expect(error()).toBeInstanceOf(AuthError);
  });

  it("forwards AuthError from apiTokenService.verify", async () => {
    vi.mocked(apiTokenService.verify).mockRejectedValue(new AuthError("revoked"));

    const { next, error } = captureNext();
    await requireAuth(makeReq("Bearer sk_revoked"), makeRes(), next);
    expect(error()).toBeInstanceOf(AuthError);
  });
});

describe("requireRole", () => {
  it("calls next with ForbiddenError when role does not match", () => {
    const req = { user: { sub: "u", email: "e", role: "user" } } as unknown as Request;
    const { next, error } = captureNext();
    requireRole("admin")(req, makeRes(), next);
    expect(error()).toBeInstanceOf(ForbiddenError);
  });

  it("calls next without error when role matches", () => {
    const req = { user: { sub: "u", email: "e", role: "admin" } } as unknown as Request;
    const { next, error } = captureNext();
    requireRole("admin")(req, makeRes(), next);
    expect(error()).toBeUndefined();
  });

  it("calls next with AuthError when req.user is missing", () => {
    const req = {} as Request;
    const { next, error } = captureNext();
    requireRole("admin")(req, makeRes(), next);
    expect(error()).toBeInstanceOf(AuthError);
  });

  it("allows multiple roles", () => {
    const req = { user: { sub: "u", email: "e", role: "user" } } as unknown as Request;
    const { next, error } = captureNext();
    requireRole("admin", "user")(req, makeRes(), next);
    expect(error()).toBeUndefined();
  });
});

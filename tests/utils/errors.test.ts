import { describe, it, expect } from "vitest";
import {
  AppError,
  ValidationError,
  AuthError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} from "../../src/utils/errors.js";

describe("AppError", () => {
  it("sets status, code, and message", () => {
    const err = new AppError(500, "TEST", "test error");
    expect(err.statusCode).toBe(500);
    expect(err.code).toBe("TEST");
    expect(err.message).toBe("test error");
    expect(err instanceof Error).toBe(true);
  });
});

describe("ValidationError", () => {
  it("is a 400 VALIDATION_ERROR", () => {
    const err = new ValidationError("bad input", [{ path: "email", message: "invalid" }]);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.details).toEqual([{ path: "email", message: "invalid" }]);
  });
});

describe("AuthError", () => {
  it("is a 401 UNAUTHORIZED", () => {
    const err = new AuthError();
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("UNAUTHORIZED");
  });
});

describe("ForbiddenError", () => {
  it("is a 403 FORBIDDEN", () => {
    const err = new ForbiddenError();
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe("FORBIDDEN");
  });
});

describe("NotFoundError", () => {
  it("is a 404 NOT_FOUND with resource name", () => {
    const err = new NotFoundError("User");
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe("NOT_FOUND");
    expect(err.message).toBe("User not found");
  });
});

describe("ConflictError", () => {
  it("is a 409 CONFLICT", () => {
    const err = new ConflictError("Email already exists");
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe("CONFLICT");
  });
});

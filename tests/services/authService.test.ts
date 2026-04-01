import { describe, it, expect, beforeEach } from "vitest";
import { AuthService } from "../../src/services/authService.js";
import { InMemoryUserRepository } from "../../src/repositories/userRepository.js";
import { AuthError, ConflictError, ValidationError } from "../../src/utils/errors.js";

function makeService() {
  return new AuthService(new InMemoryUserRepository());
}

describe("AuthService.register", () => {
  it("creates a user and returns tokens", async () => {
    const svc = makeService();
    const { user, tokens } = await svc.register("alice@example.com", "password123");
    expect(user.email).toBe("alice@example.com");
    expect(user.role).toBe("user");
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toBeTruthy();
  });

  it("normalises email to lowercase", async () => {
    const svc = makeService();
    const { user } = await svc.register("ALICE@EXAMPLE.COM", "password123");
    expect(user.email).toBe("alice@example.com");
  });

  it("throws ConflictError for duplicate email", async () => {
    const svc = makeService();
    await svc.register("dup@example.com", "password123");
    await expect(svc.register("dup@example.com", "password456")).rejects.toBeInstanceOf(ConflictError);
  });

  it("throws ValidationError when password is too short", async () => {
    const svc = makeService();
    await expect(svc.register("a@b.com", "short")).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("AuthService.login", () => {
  it("returns tokens on valid credentials", async () => {
    const svc = makeService();
    await svc.register("bob@example.com", "mypassword");
    const { tokens } = await svc.login("bob@example.com", "mypassword");
    expect(tokens.accessToken).toBeTruthy();
  });

  it("throws AuthError for unknown email", async () => {
    const svc = makeService();
    await expect(svc.login("ghost@example.com", "pass")).rejects.toBeInstanceOf(AuthError);
  });

  it("throws AuthError for wrong password", async () => {
    const svc = makeService();
    await svc.register("carol@example.com", "correctpass");
    await expect(svc.login("carol@example.com", "wrongpass")).rejects.toBeInstanceOf(AuthError);
  });
});

describe("AuthService.refresh", () => {
  it("issues new tokens on valid refresh token", async () => {
    const svc = makeService();
    const { tokens } = await svc.register("dave@example.com", "password123");
    const newTokens = await svc.refresh(tokens.refreshToken);
    expect(newTokens.accessToken).toBeTruthy();
    expect(newTokens.refreshToken).not.toBe(tokens.refreshToken); // rotated
  });

  it("throws AuthError for invalid refresh token", async () => {
    const svc = makeService();
    await expect(svc.refresh("invalid-token")).rejects.toBeInstanceOf(AuthError);
  });

  it("invalidates old refresh token after rotation", async () => {
    const svc = makeService();
    const { tokens } = await svc.register("eve@example.com", "password123");
    await svc.refresh(tokens.refreshToken);
    await expect(svc.refresh(tokens.refreshToken)).rejects.toBeInstanceOf(AuthError);
  });
});

describe("AuthService.logout", () => {
  it("invalidates the refresh token", async () => {
    const svc = makeService();
    const { tokens } = await svc.register("frank@example.com", "password123");
    svc.logout(tokens.refreshToken);
    await expect(svc.refresh(tokens.refreshToken)).rejects.toBeInstanceOf(AuthError);
  });
});

describe("AuthService.verifyAccessToken", () => {
  it("returns payload for valid token", async () => {
    const svc = makeService();
    const { tokens, user } = await svc.register("grace@example.com", "password123");
    const payload = svc.verifyAccessToken(tokens.accessToken);
    expect(payload.sub).toBe(user.id);
    expect(payload.email).toBe(user.email);
  });

  it("throws AuthError for tampered token", async () => {
    const svc = makeService();
    expect(() => svc.verifyAccessToken("invalid.token.here")).toThrow(AuthError);
  });
});

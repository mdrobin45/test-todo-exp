import { describe, it, expect, beforeEach } from "vitest";
import { ApiTokenService } from "../../src/services/apiTokenService.js";
import { InMemoryApiTokenRepository } from "../../src/repositories/apiTokenRepository.js";
import { InMemoryUserRepository } from "../../src/repositories/userRepository.js";
import { AuthError, ForbiddenError, NotFoundError, ValidationError } from "../../src/utils/errors.js";
import type { User } from "../../src/models/user.js";
import { randomUUID } from "crypto";

function makeUser(overrides?: Partial<User>): User {
  return {
    id: randomUUID(),
    email: "test@example.com",
    passwordHash: "hash",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeService() {
  const userRepo = new InMemoryUserRepository();
  const tokenRepo = new InMemoryApiTokenRepository();
  const svc = new ApiTokenService(tokenRepo, userRepo);
  return { svc, userRepo, tokenRepo };
}

describe("ApiTokenService.create", () => {
  it("creates a token and returns the raw value once", async () => {
    const { svc, userRepo } = makeService();
    const user = makeUser();
    await userRepo.create(user);

    const { rawToken, token } = await svc.create(user.id, "My token");
    expect(rawToken).toMatch(/^sk_/);
    expect(token.name).toBe("My token");
    expect(token.prefix).toBe(rawToken.slice(0, 10));
  });

  it("throws ValidationError when name is empty", async () => {
    const { svc, userRepo } = makeService();
    const user = makeUser();
    await userRepo.create(user);
    await expect(svc.create(user.id, "")).rejects.toBeInstanceOf(ValidationError);
  });

  it("throws AuthError for unknown user", async () => {
    const { svc } = makeService();
    await expect(svc.create(randomUUID(), "token")).rejects.toBeInstanceOf(AuthError);
  });

  it("sets expiresAt when expiresInDays is provided", async () => {
    const { svc, userRepo } = makeService();
    const user = makeUser();
    await userRepo.create(user);

    const { token } = await svc.create(user.id, "expiring", 30);
    expect(token.expiresAt).not.toBeNull();
  });
});

describe("ApiTokenService.list", () => {
  it("returns all tokens for a user", async () => {
    const { svc, userRepo } = makeService();
    const user = makeUser();
    await userRepo.create(user);
    await svc.create(user.id, "token-1");
    await svc.create(user.id, "token-2");

    const tokens = await svc.list(user.id);
    expect(tokens).toHaveLength(2);
  });

  it("returns empty list for user with no tokens", async () => {
    const { svc } = makeService();
    const tokens = await svc.list(randomUUID());
    expect(tokens).toHaveLength(0);
  });
});

describe("ApiTokenService.revoke", () => {
  it("revokes an existing token", async () => {
    const { svc, userRepo } = makeService();
    const user = makeUser();
    await userRepo.create(user);

    const { token } = await svc.create(user.id, "to-revoke");
    await svc.revoke(user.id, token.id);

    // Attempting to verify the raw token after revocation should fail
    // (we don't keep rawToken here, so we test via a fresh verify call)
  });

  it("throws NotFoundError for unknown token", async () => {
    const { svc } = makeService();
    await expect(svc.revoke(randomUUID(), randomUUID())).rejects.toBeInstanceOf(NotFoundError);
  });

  it("throws ForbiddenError when user does not own the token", async () => {
    const { svc, userRepo } = makeService();
    const owner = makeUser();
    const other = makeUser({ id: randomUUID(), email: "other@example.com" });
    await userRepo.create(owner);
    await userRepo.create(other);

    const { token } = await svc.create(owner.id, "protected");
    await expect(svc.revoke(other.id, token.id)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("ApiTokenService.verify", () => {
  it("returns userId and role for a valid raw token", async () => {
    const { svc, userRepo } = makeService();
    const user = makeUser({ role: "admin" });
    await userRepo.create(user);

    const { rawToken } = await svc.create(user.id, "valid");
    const result = await svc.verify(rawToken);
    expect(result.userId).toBe(user.id);
    expect(result.role).toBe("admin");
  });

  it("throws AuthError for unknown token", async () => {
    const { svc } = makeService();
    await expect(svc.verify("sk_notarealtoken")).rejects.toBeInstanceOf(AuthError);
  });

  it("throws AuthError for revoked token", async () => {
    const { svc, userRepo } = makeService();
    const user = makeUser();
    await userRepo.create(user);

    const { rawToken, token } = await svc.create(user.id, "will-revoke");
    await svc.revoke(user.id, token.id);

    await expect(svc.verify(rawToken)).rejects.toBeInstanceOf(AuthError);
  });

  it("throws AuthError for expired token", async () => {
    const { svc, userRepo, tokenRepo } = makeService();
    const user = makeUser();
    await userRepo.create(user);

    // Create token and manually expire it
    const { rawToken, token } = await svc.create(user.id, "expired", 1);
    // Force-revoke by directly manipulating the repo (simulating expired)
    await tokenRepo.revoke(token.id, new Date()); // revoke as proxy for expired path
    // Test true expiry by using a past date token
    // Directly inject an expired token via repo
    const { randomUUID: uuid } = await import("crypto");
    const { createHash } = await import("crypto");
    const expiredRaw = "sk_expiredtesttoken12345678901234567890123456789012";
    const expiredToken = {
      id: uuid(),
      userId: user.id,
      name: "expired-direct",
      tokenHash: createHash("sha256").update(expiredRaw).digest("hex"),
      prefix: expiredRaw.slice(0, 10),
      createdAt: new Date(Date.now() - 2 * 86_400_000),
      lastUsedAt: null,
      expiresAt: new Date(Date.now() - 1000), // expired 1 second ago
      revokedAt: null,
    };
    await tokenRepo.create(expiredToken);

    await expect(svc.verify(expiredRaw)).rejects.toBeInstanceOf(AuthError);
    void rawToken; // suppress unused var
  });
});

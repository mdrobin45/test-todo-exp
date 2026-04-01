import { createHash, randomBytes } from "crypto";
import { randomUUID } from "crypto";
import type { IApiTokenRepository } from "../repositories/apiTokenRepository.js";
import { apiTokenRepository } from "../repositories/apiTokenRepository.js";
import type { IUserRepository } from "../repositories/userRepository.js";
import { userRepository } from "../repositories/userRepository.js";
import type { PublicApiToken } from "../models/apiToken.js";
import { toPublicApiToken } from "../models/apiToken.js";
import type { ApiToken } from "../models/apiToken.js";
import { AuthError, ForbiddenError, NotFoundError, ValidationError } from "../utils/errors.js";

const TOKEN_PREFIX = "sk_";
const RAW_BYTES = 32; // 256-bit entropy

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export interface CreatedToken {
  rawToken: string; // shown once, never stored
  token: PublicApiToken;
}

export interface VerifiedToken {
  userId: string;
  tokenId: string;
  role: string;
}

export class ApiTokenService {
  constructor(
    private readonly repo: IApiTokenRepository,
    private readonly userRepo: IUserRepository,
  ) {}

  async create(userId: string, name: string, expiresInDays?: number): Promise<CreatedToken> {
    if (!name?.trim()) {
      throw new ValidationError("Token name is required");
    }

    const user = await this.userRepo.findById(userId);
    if (!user) throw new AuthError("User not found");

    const raw = TOKEN_PREFIX + randomBytes(RAW_BYTES).toString("hex");
    const now = new Date();
    const token: ApiToken = {
      id: randomUUID(),
      userId,
      name: name.trim(),
      tokenHash: hashToken(raw),
      prefix: raw.slice(0, 10), // e.g. "sk_a1b2c3d4"
      createdAt: now,
      lastUsedAt: null,
      expiresAt: expiresInDays ? new Date(now.getTime() + expiresInDays * 86_400_000) : null,
      revokedAt: null,
    };

    await this.repo.create(token);
    return { rawToken: raw, token: toPublicApiToken(token) };
  }

  async list(userId: string): Promise<PublicApiToken[]> {
    const tokens = await this.repo.findByUserId(userId);
    return tokens.map(toPublicApiToken);
  }

  async revoke(userId: string, tokenId: string): Promise<void> {
    const token = await this.repo.findById(tokenId);
    if (!token) throw new NotFoundError("API token");
    if (token.userId !== userId) throw new ForbiddenError();
    await this.repo.revoke(tokenId, new Date());
  }

  async verify(raw: string): Promise<VerifiedToken> {
    const hash = hashToken(raw);
    const token = await this.repo.findByTokenHash(hash);

    if (!token) throw new AuthError("Invalid API token");
    if (token.revokedAt) throw new AuthError("API token has been revoked");
    if (token.expiresAt && token.expiresAt < new Date()) throw new AuthError("API token has expired");

    const user = await this.userRepo.findById(token.userId);
    if (!user) throw new AuthError("User not found");

    // Fire-and-forget lastUsed update
    void this.repo.updateLastUsed(token.id, new Date());

    return { userId: token.userId, tokenId: token.id, role: user.role };
  }
}

export const apiTokenService = new ApiTokenService(apiTokenRepository, userRepository);

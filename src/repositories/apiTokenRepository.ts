import type { ApiToken } from "../models/apiToken.js";

export interface IApiTokenRepository {
  findById(id: string): Promise<ApiToken | null>;
  findByTokenHash(hash: string): Promise<ApiToken | null>;
  findByUserId(userId: string): Promise<ApiToken[]>;
  create(token: ApiToken): Promise<ApiToken>;
  updateLastUsed(id: string, at: Date): Promise<void>;
  revoke(id: string, at: Date): Promise<ApiToken | null>;
}

export class InMemoryApiTokenRepository implements IApiTokenRepository {
  private tokens: Map<string, ApiToken> = new Map();

  async findById(id: string): Promise<ApiToken | null> {
    return this.tokens.get(id) ?? null;
  }

  async findByTokenHash(hash: string): Promise<ApiToken | null> {
    for (const token of this.tokens.values()) {
      if (token.tokenHash === hash) return token;
    }
    return null;
  }

  async findByUserId(userId: string): Promise<ApiToken[]> {
    return Array.from(this.tokens.values()).filter((t) => t.userId === userId);
  }

  async create(token: ApiToken): Promise<ApiToken> {
    this.tokens.set(token.id, token);
    return token;
  }

  async updateLastUsed(id: string, at: Date): Promise<void> {
    const token = this.tokens.get(id);
    if (token) this.tokens.set(id, { ...token, lastUsedAt: at });
  }

  async revoke(id: string, at: Date): Promise<ApiToken | null> {
    const token = this.tokens.get(id);
    if (!token) return null;
    const revoked = { ...token, revokedAt: at };
    this.tokens.set(id, revoked);
    return revoked;
  }
}

export const apiTokenRepository = new InMemoryApiTokenRepository();

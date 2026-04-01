export interface ApiToken {
  id: string;
  userId: string;
  name: string;
  tokenHash: string; // SHA-256 of the raw token
  prefix: string; // first 8 chars of raw token for identification
  createdAt: Date;
  lastUsedAt: Date | null;
  expiresAt: Date | null;
  revokedAt: Date | null;
}

export interface PublicApiToken {
  id: string;
  name: string;
  prefix: string;
  createdAt: Date;
  lastUsedAt: Date | null;
  expiresAt: Date | null;
}

export function toPublicApiToken(token: ApiToken): PublicApiToken {
  return {
    id: token.id,
    name: token.name,
    prefix: token.prefix,
    createdAt: token.createdAt,
    lastUsedAt: token.lastUsedAt,
    expiresAt: token.expiresAt,
  };
}

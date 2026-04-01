import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { config } from "../config.js";
import { type IUserRepository, userRepository } from "../repositories/userRepository.js";
import type { User, PublicUser } from "../models/user.js";
import { toPublicUser } from "../models/user.js";
import { AuthError, ConflictError, ValidationError } from "../utils/errors.js";

const BCRYPT_ROUNDS = 12;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

// In-memory refresh token store: token -> userId
// Replace with a persistent store (DB / Redis) for production
const refreshTokens: Map<string, string> = new Map();

function issueTokens(user: User): TokenPair {
  const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
  const accessToken = jwt.sign(payload, config.auth.jwtSecret, {
    expiresIn: config.auth.jwtExpiresIn,
  } as jwt.SignOptions);
  const refreshToken = randomUUID();
  refreshTokens.set(refreshToken, user.id);
  return { accessToken, refreshToken };
}

export class AuthService {
  constructor(private readonly repo: IUserRepository) {}

  async register(email: string, password: string): Promise<{ user: PublicUser; tokens: TokenPair }> {
    if (!email || !password) {
      throw new ValidationError("email and password are required", []);
    }
    if (password.length < 8) {
      throw new ValidationError("Validation failed", [
        { path: "password", message: "Password must be at least 8 characters" },
      ]);
    }

    const existing = await this.repo.findByEmail(email);
    if (existing) {
      throw new ConflictError("A user with that email already exists");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const now = new Date();
    const user: User = {
      id: randomUUID(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: "user",
      createdAt: now,
      updatedAt: now,
    };

    await this.repo.create(user);
    const tokens = issueTokens(user);
    return { user: toPublicUser(user), tokens };
  }

  async login(email: string, password: string): Promise<{ user: PublicUser; tokens: TokenPair }> {
    const user = await this.repo.findByEmail(email);
    if (!user) throw new AuthError("Invalid email or password");

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new AuthError("Invalid email or password");

    const tokens = issueTokens(user);
    return { user: toPublicUser(user), tokens };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const userId = refreshTokens.get(refreshToken);
    if (!userId) throw new AuthError("Invalid or expired refresh token");

    const user = await this.repo.findById(userId);
    if (!user) {
      refreshTokens.delete(refreshToken);
      throw new AuthError("User not found");
    }

    // Rotate: revoke old token, issue new pair
    refreshTokens.delete(refreshToken);
    return issueTokens(user);
  }

  logout(refreshToken: string): void {
    refreshTokens.delete(refreshToken);
  }

  verifyAccessToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, config.auth.jwtSecret) as JwtPayload;
    } catch {
      throw new AuthError("Invalid or expired access token");
    }
  }

  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.repo.findById(userId);
    if (!user) throw new AuthError("User not found");
    return toPublicUser(user);
  }
}

export const authService = new AuthService(userRepository);

import type { User } from "../models/user.js";

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(user: User): Promise<User>;
  update(id: string, fields: Partial<Pick<User, "passwordHash" | "role" | "updatedAt">>): Promise<User | null>;
}

// In-memory implementation — swap for a DB-backed one when ready
export class InMemoryUserRepository implements IUserRepository {
  private users: Map<string, User> = new Map();

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === email.toLowerCase()) return user;
    }
    return null;
  }

  async create(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }

  async update(
    id: string,
    fields: Partial<Pick<User, "passwordHash" | "role" | "updatedAt">>,
  ): Promise<User | null> {
    const user = this.users.get(id);
    if (!user) return null;
    const updated = { ...user, ...fields, updatedAt: new Date() };
    this.users.set(id, updated);
    return updated;
  }
}

// Singleton instance (replaced by DI / DB layer later)
export const userRepository = new InMemoryUserRepository();

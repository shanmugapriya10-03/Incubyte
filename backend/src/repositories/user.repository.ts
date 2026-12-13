import type { DatabaseConnection } from '../config/database.js';
import type { User, UserRole } from '../types/index.js';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface IUserRepository {
  findByEmail(email: string): User | undefined;
  findById(id: number): User | undefined;
  create(input: CreateUserInput): User;
}

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export class SqliteUserRepository implements IUserRepository {
  constructor(private readonly db: DatabaseConnection) {}

  findByEmail(email: string): User | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findById(id: number): User | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  create(input: CreateUserInput): User {
    const result = this.db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(input.name, input.email, input.passwordHash, input.role, input.createdAt);

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve newly created user');
    }
    return created;
  }

  private mapRow(row: UserRow): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at,
    };
  }
}

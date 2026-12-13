import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { IUserRepository } from '../repositories/user.repository.js';
import { AppError, type JwtPayload, type PublicUser, type User } from '../types/index.js';

export interface RegisterDto {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}

export interface LoginDto {
  email?: unknown;
  password?: unknown;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const name = typeof dto.name === 'string' ? dto.name.trim() : '';
    const rawEmail = typeof dto.email === 'string' ? dto.email.trim().toLowerCase() : '';
    const password = typeof dto.password === 'string' ? dto.password : '';

    if (!name || !rawEmail || !password) {
      throw new AppError('Name, email, and password are required', 400);
    }

    if (!EMAIL_REGEX.test(rawEmail)) {
      throw new AppError('Please provide a valid email address', 400);
    }

    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters long', 400);
    }

    const existing = this.userRepository.findByEmail(rawEmail);
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = this.userRepository.create({
      name,
      email: rawEmail,
      passwordHash,
      // Always register public signups as standard users to prevent privilege escalation.
      role: 'user',
      createdAt: new Date().toISOString(),
    });

    return {
      user: this.toPublicUser(created),
      token: this.signToken(created),
    };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const email = typeof dto.email === 'string' ? dto.email.trim().toLowerCase() : '';
    const password = typeof dto.password === 'string' ? dto.password : '';

    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const user = this.userRepository.findByEmail(email);
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }

    return {
      user: this.toPublicUser(user),
      token: this.signToken(user),
    };
  }

  getProfile(userId: number): PublicUser {
    const user = this.userRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    return this.toPublicUser(user);
  }

  private toPublicUser(user: User): PublicUser {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }

  private signToken(user: User): string {
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}

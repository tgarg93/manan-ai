import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { storage } from './storage';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    username: string;
    email?: string;
  };
}

export class AuthService {
  private readonly saltRounds = 12;
  private readonly sessionExpiryHours = 24 * 7; // 7 days

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  generateSessionToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  async createUserSession(userId: number): Promise<string> {
    const sessionToken = this.generateSessionToken();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + this.sessionExpiryHours);

    await storage.createUserSession({
      userId,
      sessionToken,
      expiresAt,
    });

    return sessionToken;
  }

  async validateSession(sessionToken: string): Promise<{ id: number; username: string; email?: string } | null> {
    const session = await storage.getUserSession(sessionToken);
    if (!session || session.expiresAt < new Date()) {
      if (session) {
        await storage.deleteUserSession(sessionToken);
      }
      return null;
    }

    const user = await storage.getUser(session.userId);
    if (!user || !user.isActive) {
      return null;
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email || undefined,
    };
  }

  async revokeSession(sessionToken: string): Promise<void> {
    await storage.deleteUserSession(sessionToken);
  }

  async register(email: string, username: string, password: string): Promise<{ user: any; sessionToken: string }> {
    // Check if user already exists
    const existingEmail = await storage.getUserByEmail(email);
    if (existingEmail) {
      throw new Error('Email already exists');
    }

    // Hash password and create user
    const hashedPassword = await this.hashPassword(password);
    const user = await storage.createUser({
      username: email, // Use email as username for backward compatibility
      email,
      password: hashedPassword,
    });

    // Create session
    const sessionToken = await this.createUserSession(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
      },
      sessionToken,
    };
  }

  async login(email: string, password: string): Promise<{ user: any; sessionToken: string }> {
    const user = await storage.getUserByEmail(email);
    if (!user || !user.isActive) {
      throw new Error('Invalid credentials');
    }

    const isValidPassword = await this.verifyPassword(password, user.password);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    const sessionToken = await this.createUserSession(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
      },
      sessionToken,
    };
  }
}

export const authService = new AuthService();

// Middleware to authenticate requests
export const authenticateUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const sessionToken = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.sessionToken;

  if (!sessionToken) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const user = await authService.validateSession(sessionToken);
    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// Optional authentication - sets user if authenticated but doesn't require it
export const optionalAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const sessionToken = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.sessionToken;

  if (sessionToken) {
    try {
      const user = await authService.validateSession(sessionToken);
      if (user) {
        req.user = user;
      }
    } catch (error) {
      // Ignore authentication errors for optional auth
    }
  }

  next();
};
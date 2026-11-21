import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { query } from '../config/db.js';
import { config } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuthRequest } from '../middleware/auth.js';
import { recordEvent } from '../services/eventService.js';

// ─── Register ────────────────────────────────────────────────────────────────
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password, account_type = 'personal', invite_code } = req.body;

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      throw new AppError('Valid email and password are required', 400, 'INVALID_INPUT');
    }
    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters long', 400, 'WEAK_PASSWORD');
    }
    if (!['personal', 'team'].includes(account_type)) {
      throw new AppError('account_type must be "personal" or "team"', 400, 'INVALID_INPUT');
    }

    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (existingUser.rows.length > 0) {
      throw new AppError('A user with this email already exists', 409, 'USER_EXISTS');
    }

    // ── Team mode logic ──────────────────────────────────────────────────────
    let role = 'developer';
    let approved = true;

    if (account_type === 'team') {
      // Count existing team users — first one becomes admin automatically
      const teamCount = await query("SELECT COUNT(*) FROM users WHERE account_type = 'team'");
      const isFirstTeamUser = parseInt(teamCount.rows[0].count, 10) === 0;

      if (isFirstTeamUser) {
        // First team user → auto-admin, no invite needed
        role = 'admin';
      } else {
        // Subsequent team users need a valid invite code
        const expectedCode = config.teamInviteCode;
        if (!invite_code || invite_code !== expectedCode) {
          throw new AppError(
            'A valid invite code is required to join the team dashboard. Ask your admin.',
            403,
            'INVITE_REQUIRED'
          );
        }
        role = 'developer';
        approved = true;
      }
    }

    // ── Create user ──────────────────────────────────────────────────────────
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await query(
      `INSERT INTO users (email, password_hash, role, account_type, approved)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, role, account_type, approved, created_at`,
      [email.toLowerCase().trim(), passwordHash, role, account_type, approved]
    );

    const user = newUser.rows[0];
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, account_type: user.account_type },
      config.jwtSecret,
      { expiresIn: (config.jwtExpiresIn || '7d') as SignOptions['expiresIn'] }
    );

    await recordEvent({
      type: 'SYSTEM',
      severity: 'info',
      message: `New ${account_type} user registered: ${user.email} (${role})`,
      metadata: { userId: user.id, account_type, role },
      owner_id: user.id,
      account_type,
    });

    res.status(201).json({ success: true, data: { user, token } });
  } catch (err) {
    next(err);
  }
};

// ─── Login ───────────────────────────────────────────────────────────────────
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('Email and password are required', 400, 'INVALID_INPUT');
    }

    const result = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const user = result.rows[0];

    if (!user) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, account_type: user.account_type },
      config.jwtSecret,
      { expiresIn: (config.jwtExpiresIn || '7d') as SignOptions['expiresIn'] }
    );

    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, role: user.role, account_type: user.account_type, created_at: user.created_at },
        token,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Get Me ──────────────────────────────────────────────────────────────────
export const getMe = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');

    const result = await query(
      'SELECT id, email, role, account_type, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    const user = result.rows[0];
    if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

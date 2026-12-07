import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { env, isCloudinaryConfigured } from '../lib/env.js';
import {
  clearAuthCookies,
  createRateLimiter,
  generateCsrfToken,
  getClientIp,
  hashPassword,
  logActivity,
  sanitizePlainText,
  setAuthCookies,
  signSessionToken,
  verifyPassword,
} from '../lib/security.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';

export const authRouter = Router();

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 12,
  keyPrefix: 'auth',
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const setupSchema = z.object({
  setupToken: z.string().min(1, 'Setup token is required'),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[a-z]/, 'Password must include a lowercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
});

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

authRouter.get('/status', async (_req, res) => {
  try {
    const adminCount = await prisma.user.count({
      where: { role: 'ADMIN', isActive: true },
    });
    res.json({
      needsInitialSetup: adminCount === 0,
      setupTokenConfigured: Boolean(
        env.adminSetupToken && !env.adminSetupToken.startsWith('CHANGE_ME'),
      ),
      cloudinaryConfigured: isCloudinaryConfigured(),
      youtubeApiConfigured: Boolean(env.youtube.apiKey && env.youtube.channelId),
    });
  } catch (err) {
    console.error('[Auth Status]', err);
    res.status(500).json({ error: 'Database connection check failed' });
  }
});

authRouter.post('/setup', authRateLimiter, async (req, res) => {
  try {
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
    if (adminCount > 0) {
      res.status(403).json({ error: 'Initial administrator already exists. Public setup is disabled.' });
      return;
    }

    if (!env.adminSetupToken || env.adminSetupToken.startsWith('CHANGE_ME')) {
      res.status(503).json({
        error:
          'ADMIN_SETUP_TOKEN is not configured on the server. Set ADMIN_SETUP_TOKEN in .env or run `npm run setup:admin`.',
      });
      return;
    }

    const parsed = setupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup input' });
      return;
    }

    if (!timingSafeMatch(parsed.data.setupToken, env.adminSetupToken)) {
      res.status(403).json({ error: 'Invalid setup token' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const passwordHash = await hashPassword(parsed.data.password);

    const user = await prisma.user.create({
      data: {
        name: sanitizePlainText(parsed.data.name),
        email,
        passwordHash,
        role: 'ADMIN',
        isActive: true,
        lastLoginAt: new Date(),
      },
      select: { id: true, name: true, email: true, role: true, avatarUrl: true },
    });

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });
    const csrfToken = generateCsrfToken();
    setAuthCookies(res, token, csrfToken, env.isProduction);

    await logActivity({
      userId: user.id,
      action: 'INITIAL_ADMIN_SETUP',
      entityType: 'User',
      entityId: user.id,
      summary: `Completed initial admin setup for ${user.email}`,
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ user, csrfToken });
  } catch (err) {
    console.error('[Auth Setup]', err);
    res.status(500).json({ error: 'Failed to complete initial administrator setup' });
  }
});

authRouter.post('/login', authRateLimiter, async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });
    const csrfToken = generateCsrfToken();
    setAuthCookies(res, token, csrfToken, env.isProduction);

    await logActivity({
      userId: user.id,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      summary: `${user.name} signed in to Admin Panel`,
      ipAddress: getClientIp(req),
    });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
      csrfToken,
    });
  } catch (err) {
    console.error('[Auth Login]', err);
    res.status(500).json({ error: 'Sign-in failed. Please try again.' });
  }
});

authRouter.post('/logout', (req, res) => {
  clearAuthCookies(res);
  res.json({ ok: true });
  void req;
});

authRouter.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        bio: true,
        lastLoginAt: true,
      },
    });
    if (!user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    const csrfToken = req.cookies?.ts_csrf || generateCsrfToken();
    res.json({ user, csrfToken });
  } catch (err) {
    console.error('[Auth Me]', err);
    res.status(500).json({ error: 'Failed to load authenticated user' });
  }
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(500).optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(10, 'New password must be at least 10 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[a-z]/, 'Include at least one lowercase letter')
    .regex(/[0-9]/, 'Include at least one number')
    .optional(),
});

authRouter.patch('/profile', requireAuth, requireCsrf, async (req, res) => {
  try {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const data: { name?: string; bio?: string | null; passwordHash?: string } = {};
    if (parsed.data.name) data.name = sanitizePlainText(parsed.data.name);
    if (parsed.data.bio !== undefined) {
      data.bio = parsed.data.bio ? sanitizePlainText(parsed.data.bio) : null;
    }

    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        res.status(400).json({ error: 'Current password is required to set a new password' });
        return;
      }
      const matches = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
      if (!matches) {
        res.status(403).json({ error: 'Current password is incorrect' });
        return;
      }
      data.passwordHash = await hashPassword(parsed.data.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: { id: true, name: true, email: true, role: true, avatarUrl: true, bio: true },
    });

    res.json({ user: updated });
  } catch (err) {
    console.error('[Profile Update]', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

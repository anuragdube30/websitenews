import { describe, expect, it, vi, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { PGlite } from '@electric-sql/pglite';
import {
  estimateReadingTime,
  hashPassword,
  sanitizeArticleHtml,
  sanitizePlainText,
  signSessionToken,
  slugify,
  verifyPassword,
  verifySessionToken,
} from '../server/lib/security.js';
import { validateImageMagicBytes } from '../server/lib/cloudinary.js';
import { BRAND, MAIN_NAV_ITEMS } from '../src/lib/constants';

describe('PostgreSQL Prisma Migration SQL Verification', () => {
  it('executes 0001_init/migration.sql cleanly in embedded PostgreSQL (PGlite)', async () => {
    const db = new PGlite();
    const sqlPath = path.resolve(process.cwd(), 'prisma/migrations/0001_init/migration.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await db.exec(sql);

    const tables = await db.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;`,
    );
    const names = tables.rows.map((r) => r.tablename);
    expect(names).toEqual(
      expect.arrayContaining([
        'User',
        'Category',
        'Tag',
        'Article',
        'ArticleTag',
        'Media',
        'Video',
        'Comment',
        'NewsletterSubscriber',
        'ContactMessage',
        'SiteSetting',
        'ActivityLog',
      ]),
    );
    await db.close();
  });
});

describe('Security, Sanitization & Validation', () => {
  it('hashes and verifies passwords securely with bcrypt', async () => {
    const hash = await hashPassword('StrongPass99');
    expect(hash).not.toBe('StrongPass99');
    expect(await verifyPassword('StrongPass99', hash)).toBe(true);
    expect(await verifyPassword('WrongPass', hash)).toBe(false);
  });

  it('signs and verifies JWT session tokens', async () => {
    const token = await signSessionToken({
      sub: 'user_123',
      email: 'editor@tellyshine.test',
      role: 'ADMIN',
      name: 'Editor',
    });
    const payload = await verifySessionToken(token);
    expect(payload).toMatchObject({
      sub: 'user_123',
      email: 'editor@tellyshine.test',
      role: 'ADMIN',
    });
  });

  it('strips XSS scripts and unsafe iframes from article HTML while preserving safe editorial markup', () => {
    const dirty = `<h2>Breaking Update</h2><p>Hello <strong>World</strong></p><script>alert("xss")</script><img src="https://example.com/a.jpg" onerror="alert(1)" /><iframe src="https://evil.example/embed"></iframe><iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>`;
    const clean = sanitizeArticleHtml(dirty);
    expect(clean).toContain('<h2>Breaking Update</h2>');
    expect(clean).toContain('<strong>World</strong>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('evil.example');
    expect(clean).toContain('youtube.com/embed/dQw4w9WgXcQ');
  });

  it('strips HTML tags from plain text inputs', () => {
    expect(sanitizePlainText('<b>Anurag</b><script>1</script>')).toBe('Anurag');
  });

  it('generates clean SEO slugs and reading time estimates', () => {
    expect(slugify('Yeh Rishta Kya Kehlata Hai: Big Twist!')).toBe(
      'yeh-rishta-kya-kehlata-hai-big-twist',
    );
    expect(estimateReadingTime('<p>' + 'word '.repeat(450) + '</p>')).toBe(3);
  });

  it('validates image magic bytes and rejects non-image payloads', () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const textPayload = Buffer.from('<?php echo "hack"; ?>');

    expect(validateImageMagicBytes(pngHeader)).toBe('image/png');
    expect(validateImageMagicBytes(jpegHeader)).toBe('image/jpeg');
    expect(validateImageMagicBytes(textPayload)).toBeNull();
  });
});

describe('Brand Identity, Navigation & Special A.D WhatsApp Badge', () => {
  it('uses exact verified brand identity, gold colors, social links, and A.D WhatsApp pre-filled URL', () => {
    expect(BRAND.name).toBe('TELLY SHINE ENTERTAINMENT');
    expect(BRAND.tagline).toBe('Your Daily Dose of Entertainment.');
    expect(BRAND.colors).toEqual({
      primaryGold: '#D4A017',
      champagneGold: '#E8C66A',
      charcoal: '#202020',
      white: '#FFFFFF',
    });
    expect(BRAND.youtubeUrl).toBe('https://www.youtube.com/@TellyShineofficial456');
    expect(BRAND.instagramUrl).toBe(
      'https://www.instagram.com/reel/DgEwYTao2bY/?jplx=MWljNm5hZ3E4Y3B3Nw==',
    );
    expect(BRAND.facebookUrl).toBe('https://www.facebook.com/share/1DzvVUqAEb/');
    expect(BRAND.adWhatsAppUrl).toBe(
      'https://wa.me/918369020464?text=Hi%20Anurag!%20I%20visited%20your%20TELLY%20SHINE%20ENTERTAINMENT%20website%20and%20would%20like%20to%20discuss%20a%20website%20development%20project.%20Please%20share%20the%20details%20and%20pricing.',
    );
  });

  it('does not expose developer credit or visible phone numbers in public components', () => {
    const footerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/SiteFooter.tsx'),
      'utf8',
    );
    const staticSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/public/StaticPages.tsx'),
      'utf8',
    );
    expect(footerSrc).not.toMatch(/ANURAG DUBEY|Designed &amp; Developed|83690/i);
    expect(staticSrc).not.toMatch(/83690|ANURAG DUBEY/i);
  });

  it('includes the Founder & Creator profile section for Sachin Dubey on Contact Us with valid image asset', () => {
    const staticSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/public/StaticPages.tsx'),
      'utf8',
    );
    const founderImgPath = path.resolve(process.cwd(), 'public/images/founder-sachin-dubey.jpg');
    expect(fs.existsSync(founderImgPath)).toBe(true);
    expect(staticSrc).toContain('Sachin Dubey');
    expect(staticSrc).toContain('Founder &amp; Creator');
    expect(staticSrc).toContain('/images/founder-sachin-dubey.jpg');
  });

  it('removes the horizontal promotional banner and its banner-only assets completely', () => {
    const headerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/SiteHeader.tsx'),
      'utf8',
    );
    expect(headerSrc).not.toContain('header-banner.svg');
    expect(headerSrc).not.toContain('banner-indian-tv.jpg');
    expect(headerSrc).not.toContain('banner-bollywood.jpg');
    expect(headerSrc).not.toContain('banner-bts.jpg');
    expect(headerSrc).not.toContain('Discover the Stories Behind the Screen');
    expect(headerSrc).not.toContain('Telly Shine Entertainment Showcase');
    expect(headerSrc).not.toContain('TV • Bollywood • BTS');
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/images/header-banner.svg'))).toBe(false);
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/images/banner-indian-tv.jpg'))).toBe(false);
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/images/banner-bollywood.jpg'))).toBe(false);
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/images/banner-bts.jpg'))).toBe(false);
  });

  it('includes all 11 required navigation items without Written Updates or Spoilers', () => {
    expect(MAIN_NAV_ITEMS.map((i) => i.label)).toEqual([
      'Home',
      'TV Serials',
      'Upcoming Episodes',
      'Bollywood',
      'Celebrity News',
      'Interviews',
      'BTS',
      'Exclusive Videos',
      'Trending',
      'About Us',
      'Contact Us',
    ]);
  });
});

describe('Express API & Security Integration Tests', () => {
  let app: ReturnType<typeof import('../server/app.js').createApp>;

  beforeAll(async () => {
    vi.resetModules();
    const mod = await import('../server/app.js');
    app = mod.createApp();
  });

  it('responds healthy on GET /api/health with noindex header', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-robots-tag']).toBe('noindex, nofollow');
  });

  it('serves robots.txt blocking /admin and /api', async () => {
    const res = await request(app).get('/robots.txt');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Disallow: /admin');
    expect(res.text).toContain('Disallow: /api/');
    expect(res.text).toContain('Sitemap:');
  });

  it('rejects unauthenticated requests to protected admin routes', async () => {
    const res = await request(app).get('/api/admin/dashboard');
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated article creation and media upload', async () => {
    const res1 = await request(app).post('/api/admin/articles').send({ title: 'Test' });
    const res2 = await request(app).post('/api/admin/media/upload');
    expect(res1.status).toBe(401);
    expect(res2.status).toBe(401);
  });

  it('validates contact, newsletter subscribe/unsubscribe, and honeypot payloads', async () => {
    const badContact = await request(app).post('/api/public/contact').send({
      name: 'A',
      email: 'not-an-email',
      subject: 'Hi',
      message: 'short',
    });
    const badNewsletter = await request(app).post('/api/public/newsletter/subscribe').send({
      email: 'bad-email',
    });
    const badUnsub = await request(app).post('/api/public/newsletter/unsubscribe').send({
      email: 'bad-email',
    });
    const honeypotBot = await request(app).post('/api/public/contact').send({
      name: 'Bot User',
      email: 'bot@example.com',
      subject: 'Spam subject',
      message: 'This is a spam message body from a bot.',
      website: 'https://spam.example.com',
    });
    expect(badContact.status).toBe(400);
    expect(badNewsletter.status).toBe(400);
    expect(badUnsub.status).toBe(400);
    expect(honeypotBot.status).toBe(201);
  });

  it('restores Vercel rewritten SEO paths in api/index handler', async () => {
    const mod = await import('../api/index.js');
    const res = await request(mod.default).get('/api/index?path=/robots.txt');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Disallow: /admin');
  });
});

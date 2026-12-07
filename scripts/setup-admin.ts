import dotenv from 'dotenv';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { prisma } from '../server/lib/prisma.js';
import { hashPassword } from '../server/lib/security.js';

dotenv.config();

async function main() {
  const rl = readline.createInterface({ input, output });

  try {
    let name = process.env.ADMIN_NAME?.trim() || '';
    let email = process.env.ADMIN_EMAIL?.trim() || '';
    let password = process.env.ADMIN_PASSWORD?.trim() || '';

    if (!name) {
      name = (await rl.question('Administrator Full Name (e.g. Anurag Dubey): ')).trim() || 'Editorial Admin';
    }
    if (!email) {
      email = (await rl.question('Administrator Email: ')).trim();
    }
    if (!password) {
      password = (await rl.question('Administrator Password (min 10 chars, upper+lower+number): ')).trim();
    }

    if (!email || !email.includes('@')) {
      throw new Error('A valid ADMIN_EMAIL is required.');
    }
    if (
      password.length < 10 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      throw new Error(
        'Password must be at least 10 characters long and contain uppercase, lowercase, and numeric characters.',
      );
    }

    const passwordHash = await hashPassword(password);
    const normalizedEmail = email.toLowerCase();

    const admin = await prisma.user.upsert({
      where: { email: normalizedEmail },
      create: {
        name,
        email: normalizedEmail,
        passwordHash,
        role: 'ADMIN',
        isActive: true,
        bio: 'Chief Editor & Administrator at TELLY SHINE ENTERTAINMENT',
      },
      update: {
        name,
        passwordHash,
        role: 'ADMIN',
        isActive: true,
      },
      select: { id: true, name: true, email: true, role: true },
    });

    await prisma.activityLog.create({
      data: {
        userId: admin.id,
        action: 'CLI_ADMIN_SETUP',
        entityType: 'User',
        entityId: admin.id,
        summary: `Administrator account provisioned for ${admin.email}`,
      },
    });

    console.log(`\nAdministrator ready: ${admin.name} <${admin.email}> [${admin.role}]`);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Setup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

/** Mismas credenciales que getDemoAccounts() y prisma/seed.ts */
const DEMO_ACCOUNTS = [
  { email: 'admin@restaurante.gt', password: 'Admin123*' },
  { email: 'supervisor@restaurante.gt', password: 'Supervisor123*' },
  { email: 'cajero@restaurante.gt', password: 'Caja123*' },
  { email: 'mesero@restaurante.gt', password: 'Mesero123*' },
  { email: 'cocina@restaurante.gt', password: 'Cocina123*' },
  { email: 'bar@restaurante.gt', password: 'Bar123456*' },
  { email: 'pasteleria@restaurante.gt', password: 'Pastel123*' },
  { email: 'kiosko@restaurante.gt', password: 'Kiosko123*' },
] as const;

const prisma = new PrismaClient();

async function main() {
  let updated = 0;
  let missing = 0;

  for (const account of DEMO_ACCOUNTS) {
    const user = await prisma.user.findUnique({ where: { email: account.email } });
    if (!user) {
      missing += 1;
      console.warn(`Omitido (no existe): ${account.email}`);
      continue;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: bcrypt.hashSync(account.password, 10),
        isActive: true,
      },
    });
    updated += 1;
    console.log(`OK: ${account.email} (id ${user.id})`);
  }

  console.log(JSON.stringify({ updated, missing, total: DEMO_ACCOUNTS.length }));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
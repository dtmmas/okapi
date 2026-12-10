import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] ?? '').trim().toLowerCase();
  if (email) {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true, permissionMode: true, permissionsJson: true, tenantId: true },
    });
    const roleProfile = user
      ? await prisma.roleProfile.findFirst({
          where: { tenantId: user.tenantId, role: user.role },
          select: { permissionsJson: true },
        })
      : null;
    console.log(JSON.stringify({ user, roleProfile }, null, 2));
    return;
  }

  const cashiers = await prisma.user.findMany({
    where: { role: 'CASHIER' },
    select: { id: true, email: true, permissionMode: true, permissionsJson: true, tenantId: true },
    orderBy: { id: 'asc' },
  });
  const tenantId = cashiers[0]?.tenantId;
  const roleProfile = tenantId
    ? await prisma.roleProfile.findFirst({
        where: { tenantId, role: 'CASHIER' },
        select: { permissionsJson: true },
      })
    : null;
  console.log(JSON.stringify({ cashiers, roleProfile }, null, 2));
}

main()
  .finally(() => prisma.$disconnect());
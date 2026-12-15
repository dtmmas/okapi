import 'dotenv/config';
import { PrismaClient, RoleCode } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ADMIN_EMAIL = 'admin@restaurante.gt';
const ADMIN_PASSWORD = 'Admin123*';

async function main() {
  const userCount = await prisma.user.count();
  const tenantCount = await prisma.tenant.count();

  if (userCount > 0 || tenantCount > 0) {
    throw new Error(
      'La base ya tiene datos. Ejecuta antes: npx prisma db push --force-reset --accept-data-loss',
    );
  }

  const tenant = await prisma.tenant.create({
    data: {
      name: 'Restaurante',
      currencyCode: 'GTQ',
      currencySymbol: 'Q',
      branches: {
        create: {
          name: 'Sucursal Principal',
          city: 'Guatemala',
          address: 'Pendiente de configurar',
          phone: '',
        },
      },
    },
    include: { branches: true },
  });

  const branch = tenant.branches[0];
  await prisma.user.create({
    data: {
      tenantId: tenant.id,
      branchId: branch.id,
      role: RoleCode.ADMIN,
      name: 'Administrador',
      email: ADMIN_EMAIL,
      passwordHash: bcrypt.hashSync(ADMIN_PASSWORD, 8),
      isActive: true,
    },
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        tenant: { id: tenant.id, name: tenant.name },
        branch: { id: branch.id, name: branch.name },
        admin: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
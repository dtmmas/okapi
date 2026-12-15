import 'dotenv/config';
import { Prisma, PrismaClient, RoleCode } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { getDefaultRoleProfile, permissionCatalog } from '../api/lib/permissions.js';

const prisma = new PrismaClient();

const KIOSK_EMAIL = 'kiosko@restaurante.gt';
const KIOSK_PASSWORD = 'Kiosko123*';

function parsePermissions(json: unknown): string[] {
  if (!Array.isArray(json)) return [];
  return json.filter((item): item is string => typeof item === 'string');
}

function mergeCatalogCodes(existing: string[]): string[] {
  const catalog = new Set(permissionCatalog.map((item) => item.code));
  const next = new Set(existing.filter((code) => catalog.has(code)));
  for (const code of catalog) {
    next.add(code);
  }
  return [...next];
}

async function main() {
  const tenant = await prisma.tenant.findFirst({ orderBy: { id: 'asc' } });
  if (!tenant) {
    console.warn('No hay tenant en la base. Ejecuta seed o bootstrap primero.');
    return;
  }

  const branch =
    (await prisma.branch.findFirst({ where: { tenantId: tenant.id }, orderBy: { id: 'asc' } })) ??
    null;
  if (!branch) {
    console.warn('No hay sucursal para el tenant.');
    return;
  }

  const kioskProfile = getDefaultRoleProfile('KIOSK');
  await prisma.roleProfile.upsert({
    where: { tenantId_role: { tenantId: tenant.id, role: RoleCode.KIOSK } },
    create: {
      tenantId: tenant.id,
      role: RoleCode.KIOSK,
      name: kioskProfile.name,
      description: kioskProfile.description,
      sortOrder: kioskProfile.sortOrder,
      permissionsJson: kioskProfile.permissions as Prisma.JsonArray,
    },
    update: {
      name: kioskProfile.name,
      description: kioskProfile.description,
      sortOrder: kioskProfile.sortOrder,
      permissionsJson: kioskProfile.permissions as Prisma.JsonArray,
    },
  });
  console.log('Rol KIOSK actualizado (KIOSK_ONLY).');

  const adminProfile = await prisma.roleProfile.findUnique({
    where: { tenantId_role: { tenantId: tenant.id, role: RoleCode.ADMIN } },
  });
  if (adminProfile) {
    const merged = mergeCatalogCodes(parsePermissions(adminProfile.permissionsJson));
    await prisma.roleProfile.update({
      where: { id: adminProfile.id },
      data: { permissionsJson: merged as Prisma.JsonArray },
    });
    console.log('Rol ADMIN sincronizado con catálogo (incluye KIOSK_USE si faltaba).');
  }

  const supervisorProfile = await prisma.roleProfile.findUnique({
    where: { tenantId_role: { tenantId: tenant.id, role: RoleCode.SUPERVISOR } },
  });
  if (supervisorProfile) {
    const existing = parsePermissions(supervisorProfile.permissionsJson);
    const defaults = getDefaultRoleProfile('SUPERVISOR').permissions;
    const next = [...new Set([...existing, ...defaults])];
    await prisma.roleProfile.update({
      where: { id: supervisorProfile.id },
      data: { permissionsJson: next as Prisma.JsonArray },
    });
    console.log('Rol SUPERVISOR sincronizado (incluye KIOSK_USE si faltaba).');
  }

  const existingKioskUser = await prisma.user.findUnique({ where: { email: KIOSK_EMAIL } });
  if (existingKioskUser) {
    await prisma.user.update({
      where: { id: existingKioskUser.id },
      data: {
        role: RoleCode.KIOSK,
        isActive: true,
        passwordHash: bcrypt.hashSync(KIOSK_PASSWORD, 8),
      },
    });
    console.log(`Usuario ${KIOSK_EMAIL} actualizado (contraseña demo restablecida).`);
  } else {
    await prisma.user.create({
      data: {
        tenantId: tenant.id,
        branchId: branch.id,
        role: RoleCode.KIOSK,
        name: 'Kiosko',
        email: KIOSK_EMAIL,
        passwordHash: bcrypt.hashSync(KIOSK_PASSWORD, 8),
        isActive: true,
      },
    });
    console.log(`Usuario ${KIOSK_EMAIL} creado.`);
  }

  console.log(`Listo. Acceso kiosko: ${KIOSK_EMAIL} / ${KIOSK_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
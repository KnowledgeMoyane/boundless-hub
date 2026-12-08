import { PrismaClient, Role, Module } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const ADMINS = [
  { name: 'Knowledge', surname: 'Moyane', email: 'knowledge@boundlesstech.co.za' },
  { name: 'Lesego', surname: 'Admin', email: 'lesego@boundlesstech.co.za' },
  { name: 'Zakes', surname: 'Admin', email: 'zakes@boundlesstech.co.za' },
];

async function main() {
  const defaultPassword = await argon2.hash('BoundlessAdmin@2024', {
    type: argon2.argon2id,
  });

  for (const admin of ADMINS) {
    await prisma.user.upsert({
      where: { email: admin.email },
      update: {},
      create: {
        ...admin,
        email: admin.email,
        password: defaultPassword,
        role: Role.ADMIN,
        modules: [Module.SOCIALS, Module.ATTENDANCE, Module.AUDIT],
      },
    });
    console.log(`Seeded admin: ${admin.name} (${admin.email})`);
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

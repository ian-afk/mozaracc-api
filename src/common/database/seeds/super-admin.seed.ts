import 'reflect-metadata';
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { isEmail } from 'class-validator';
import dataSource from '../typeorm-dbconfig';
import { User } from '../../../module/user/entity/user.entity';

async function seedSuperAdmin(): Promise<void> {
  const password = process.env.SUPER_ADMIN_PASS;
  const email = process.env.SUPER_ADMIN_EMAIL?.trim();
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUND);

  if (!password?.trim()) {
    throw new Error('super_admin_pass must be set in .env');
  }
  if (!email || !isEmail(email)) {
    throw new Error('super_admin_email must be a valid email in .env');
  }
  if (!Number.isInteger(saltRounds) || saltRounds < 4 || saltRounds > 31) {
    throw new Error('BCRYPT_SALT_ROUND must be an integer between 4 and 31');
  }

  await dataSource.initialize();
  try {
    const users = dataSource.getRepository(User);
    const existingUser = await users.findOneBy({ email });

    if (existingUser) {
      if (existingUser.userRole !== 'super_admin') {
        throw new Error(
          'The configured email belongs to a non-super-admin user',
        );
      }
      console.log('Super admin already exists; skipped.');
      return;
    }

    await users.save(
      users.create({
        email,
        name: process.env.super_admin_name?.trim() || 'Andrew Molo',
        companyName:
          process.env.super_admin_company_name?.trim() || 'Mozar Accounting',
        password: await bcrypt.hash(password, saltRounds),
        userRole: 'super_admin',
        createdByUserId: null,
      }),
    );
    console.log('Super admin created successfully.');
  } finally {
    await dataSource.destroy();
  }
}

void seedSuperAdmin().catch((error: unknown) => {
  // Avoid printing database errors that could contain credentials or user data.
  console.error(
    'Super admin seeding failed:',
    error instanceof Error ? error.message : 'Unknown error',
  );
  process.exitCode = 1;
});

/**
 * Full demo seed: 1 admin, 4 operators, customers with varied balances, sample pending transactions.
 * Idempotent: safe to re-run (matches by email / transaction reference).
 *
 * From `api/` directory:
 *   npm run db:seed
 *
 * Prerequisites: migrations applied, empty or existing DB.
 *
 * --- Demo accounts (password for all: userpass123) — Algerian-style names ---
 * Admin:     admin@gmail.com       (Ahmed Benali)
 * Operator1: operator1@gmail.com  (Walid Khelifi)
 * Operator2: operator2@gmail.com  (Mouhamed Meziane)
 * Operator3: operator3@gmail.com  (Farouk Slimani)
 * Operator4: operator4@gmail.com  (Badr Boudjemaa)
 */
import * as dotenv from 'dotenv';
import * as path from 'path';
import { hash } from 'bcryptjs';
import { DataSource } from 'typeorm';
import dataSource from '../type-orm.config';
import { UserEntity } from '../src/user/entities/user.entity';
import { UserRole } from '../src/user/entities/user-role.enum';
import { CustomerEntity } from '../src/customer/entities/customer.entity';
import { CustomerStatus } from '../src/customer/entities/customer-status.enum';
import { TransactionEntity } from '../src/transaction/entities/transaction.entity';
import { TransactionStatus } from '../src/transaction/entities/transaction-status.enum';
import { TransactionType } from '../src/transaction/entities/transaction-type.enum';

const SEED_PASSWORD = 'userpass123';

type SeedUser = {
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
};

const SEED_USERS: SeedUser[] = [
  {
    email: 'admin@gmail.com',
    firstName: 'Ahmed',
    lastName: 'Benali',
    role: UserRole.ADMIN,
  },
  {
    email: 'operator1@gmail.com',
    firstName: 'Walid',
    lastName: 'Khelifi',
    role: UserRole.OPERATOR,
  },
  {
    email: 'operator2@gmail.com',
    firstName: 'Mouhamed',
    lastName: 'Meziane',
    role: UserRole.OPERATOR,
  },
  {
    email: 'operator3@gmail.com',
    firstName: 'Farouk',
    lastName: 'Slimani',
    role: UserRole.OPERATOR,
  },
  {
    email: 'operator4@gmail.com',
    firstName: 'Badr',
    lastName: 'Boudjemaa',
    role: UserRole.OPERATOR,
  },
];

type SeedCustomer = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  walletBalance: string;
  status: CustomerStatus;
};

const SEED_CUSTOMERS: SeedCustomer[] = [
  {
    email: 'amira.benkhelifa@gmail.com',
    firstName: 'Amira',
    lastName: 'Benkhelifa',
    phone: '+2135550101',
    walletBalance: '0.00',
    status: CustomerStatus.ACTIVE,
  },
  {
    email: 'hakim.ziani@gmail.com',
    firstName: 'Hakim',
    lastName: 'Ziani',
    phone: '+2135550102',
    walletBalance: '150.25',
    status: CustomerStatus.ACTIVE,
  },
  {
    email: 'salima.boukhalfa@gmail.com',
    firstName: 'Salima',
    lastName: 'Boukhalfa',
    phone: '+2135550103',
    walletBalance: '500.00',
    status: CustomerStatus.ACTIVE,
  },
  {
    email: 'nabil.taibi@gmail.com',
    firstName: 'Nabil',
    lastName: 'Taibi',
    phone: '+2135550104',
    walletBalance: '2000.00',
    status: CustomerStatus.ACTIVE,
  },
  {
    email: 'lamia.hamidi@gmail.com',
    firstName: 'Lamia',
    lastName: 'Hamidi',
    phone: '+2135550105',
    walletBalance: '10000.50',
    status: CustomerStatus.ACTIVE,
  },
  {
    email: 'karim.touati@gmail.com',
    firstName: 'Karim',
    lastName: 'Touati',
    phone: '+2135550106',
    walletBalance: '48.99',
    status: CustomerStatus.ACTIVE,
  },
  {
    email: 'rym.ouyahia@gmail.com',
    firstName: 'Rym',
    lastName: 'Ouyahia',
    phone: '+2135550107',
    walletBalance: '7500.00',
    status: CustomerStatus.ACTIVE,
  },
  {
    email: 'djamel.benseghir@gmail.com',
    firstName: 'Djamel',
    lastName: 'Benseghir',
    phone: '+2135550199',
    walletBalance: '3000.00',
    status: CustomerStatus.SUSPENDED,
  },
];

/** Pending txs: reference, customer email, amount, type — validated against balance at seed time */
type SeedPendingTx = {
  reference: string;
  customerEmail: string;
  amount: string;
  type: TransactionType;
};

const SEED_PENDING_TXS: SeedPendingTx[] = [
  { reference: 'SEED-DEMO-PEND-001', customerEmail: 'hakim.ziani@gmail.com', amount: '75.00', type: TransactionType.DEPOSIT },
  { reference: 'SEED-DEMO-PEND-002', customerEmail: 'salima.boukhalfa@gmail.com', amount: '120.00', type: TransactionType.WITHDRAWAL },
  { reference: 'SEED-DEMO-PEND-003', customerEmail: 'nabil.taibi@gmail.com', amount: '250.00', type: TransactionType.DEPOSIT },
  { reference: 'SEED-DEMO-PEND-004', customerEmail: 'lamia.hamidi@gmail.com', amount: '999.99', type: TransactionType.WITHDRAWAL },
  { reference: 'SEED-DEMO-PEND-005', customerEmail: 'rym.ouyahia@gmail.com', amount: '50.00', type: TransactionType.DEPOSIT },
];

async function upsertUsers(ds: DataSource, passwordHash: string): Promise<Map<string, number>> {
  const repo = ds.getRepository(UserEntity);
  const idByEmail = new Map<string, number>();

  for (const u of SEED_USERS) {
    const email = u.email.toLowerCase();
    let row = await repo.findOne({ where: { email } });
    if (!row) {
      row = repo.create({
        email,
        firstName: u.firstName,
        lastName: u.lastName,
        passwordHash,
        role: u.role,
        token: '',
      });
      await repo.save(row);
      console.log(`  + user created: ${email} (${u.role})`);
    } else {
      row.firstName = u.firstName;
      row.lastName = u.lastName;
      row.passwordHash = passwordHash;
      row.role = u.role;
      await repo.save(row);
      console.log(`  ~ user updated: ${email} (${u.role})`);
    }
    idByEmail.set(email, row.id);
  }
  return idByEmail;
}

async function upsertCustomers(ds: DataSource): Promise<Map<string, number>> {
  const repo = ds.getRepository(CustomerEntity);
  const idByEmail = new Map<string, number>();

  for (const c of SEED_CUSTOMERS) {
    const email = c.email.toLowerCase();
    let row = await repo.findOne({ where: { email } });
    if (!row) {
      row = repo.create({
        email,
        firstName: c.firstName,
        lastName: c.lastName,
        phone: c.phone,
        status: c.status,
        walletBalance: c.walletBalance,
      });
      await repo.save(row);
      console.log(`  + customer: ${email} balance=${c.walletBalance} (${c.status})`);
    } else {
      row.firstName = c.firstName;
      row.lastName = c.lastName;
      row.phone = c.phone;
      row.status = c.status;
      row.walletBalance = c.walletBalance;
      await repo.save(row);
      console.log(`  ~ customer: ${email} balance=${c.walletBalance} (${c.status})`);
    }
    idByEmail.set(email, row.id);
  }
  return idByEmail;
}

async function seedPendingTransactions(
  ds: DataSource,
  userIds: Map<string, number>,
  customerIds: Map<string, number>,
): Promise<void> {
  const repo = ds.getRepository(TransactionEntity);
  const operatorEmail = 'operator1@gmail.com';
  const createdBy = userIds.get(operatorEmail);
  if (!createdBy) {
    throw new Error(`Seed expects ${operatorEmail} to exist`);
  }

  for (const tx of SEED_PENDING_TXS) {
    const customerId = customerIds.get(tx.customerEmail.toLowerCase());
    if (!customerId) {
      console.warn(`  ! skip tx ${tx.reference}: unknown customer ${tx.customerEmail}`);
      continue;
    }

    const exists = await repo.findOne({ where: { reference: tx.reference } });
    if (exists) {
      console.log(`  = tx exists: ${tx.reference}`);
      continue;
    }

    if (tx.type === TransactionType.WITHDRAWAL) {
      const cust = await ds.getRepository(CustomerEntity).findOneBy({ id: customerId });
      if (!cust) continue;
      if (cust.status === CustomerStatus.SUSPENDED) {
        console.warn(`  ! skip withdrawal ${tx.reference}: suspended customer`);
        continue;
      }
      const bal = parseFloat(cust.walletBalance);
      if (bal < parseFloat(tx.amount)) {
        console.warn(`  ! skip withdrawal ${tx.reference}: insufficient balance`);
        continue;
      }
    }

    const row = repo.create({
      reference: tx.reference,
      customerId,
      amount: tx.amount,
      type: tx.type,
      status: TransactionStatus.PENDING,
      createdBy,
      approvedBy: null,
    });
    await repo.save(row);
    console.log(`  + pending tx: ${tx.reference} ${tx.type} ${tx.amount}`);
  }
}

async function run(): Promise<void> {
  dotenv.config({ path: path.join(__dirname, '..', '.env') });

  console.log('Seeding database…');
  await dataSource.initialize();

  const passwordHash = await hash(SEED_PASSWORD, 10);

  console.log('Users (password: userpass123):');
  const userIds = await upsertUsers(dataSource, passwordHash);

  console.log('Customers:');
  const customerIds = await upsertCustomers(dataSource);

  console.log('Pending transactions (creator: operator1@gmail.com):');
  await seedPendingTransactions(dataSource, userIds, customerIds);

  await dataSource.destroy();
  console.log('\nDone. Login with admin@gmail.com or operator1@gmail.com (same password).');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

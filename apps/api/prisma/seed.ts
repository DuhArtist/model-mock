import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import * as bcrypt from 'bcryptjs'
import { PrismaClient } from '../src/generated/prisma/client.js'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env')
  }

  const passwordHash = await bcrypt.hash(password, 12)

  const admin = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'ADMIN' },
    create: {
      email,
      passwordHash,
      name: 'DuhArtist',
      role: 'ADMIN',
    },
  })

  const tiers = [
  { name: 'Free',     months: 1, priceCents: 0,    sortOrder: 0 },
  { name: 'Monthly',  months: 1, priceCents: 999,  sortOrder: 1 },
  { name: '3 Months', months: 3, priceCents: 2699, sortOrder: 2 },
  { name: '6 Months', months: 6, priceCents: 4999, sortOrder: 3 },
];

for (const t of tiers) {
  await prisma.subscriptionTier.upsert({
    where: { name: t.name },
    update: { months: t.months, priceCents: t.priceCents, sortOrder: t.sortOrder, active: true },
    create: t,
  });
}

  console.log(`✅ Admin user ready:`)
  console.log(`   Email: ${admin.email}`)
  console.log(`   ID:    ${admin.id}`)
  console.log(`   Role:  ${admin.role}`)
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
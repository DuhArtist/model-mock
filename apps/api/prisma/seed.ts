import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import pkg from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const { PrismaClient } = pkg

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
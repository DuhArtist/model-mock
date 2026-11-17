import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.js'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL must be set in .env')

const parsed = new URL(url)
const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'

const adapter = new PrismaPg({
  host: parsed.hostname,
  port: Number(parsed.port || 5432),
  user: decodeURIComponent(parsed.username),
  password: decodeURIComponent(parsed.password),
  database: parsed.pathname.replace(/^\//, ''),
  ssl: isLocal ? false : { rejectUnauthorized: false },
})

export const prisma = new PrismaClient({ adapter })
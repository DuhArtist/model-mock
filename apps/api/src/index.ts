import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { SHARED_PACKAGE_VERSION } from '@duhartist/shared'
import { prisma } from './lib/prisma.js'
import { authRouter } from './routes/auth.js'

dotenv.config()

const app = express()
const PORT = Number(process.env.PORT ?? 3000)
const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

app.use(cors({ origin: allowedOrigins }))
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'duhartist-api',
    sharedVersion: SHARED_PACKAGE_VERSION,
    timestamp: new Date().toISOString(),
  })
})

app.get('/api/health/db', async (_req, res) => {
  try {
    const userCount = await prisma.user.count()
    res.json({
      status: 'ok',
      database: 'connected',
      userCount,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('DB health check failed:', error)
    res.status(500).json({
      status: 'error',
      database: 'unreachable',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

app.use('/api/auth', authRouter)

app.listen(PORT, () => {
  console.log(`✅ API running on http://localhost:${PORT}`)
})
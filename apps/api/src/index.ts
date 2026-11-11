import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { SHARED_PACKAGE_VERSION } from '@duhartist/shared'

dotenv.config()

const app = express()
const PORT = Number(process.env.PORT ?? 3000)

app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'duhartist-api',
    sharedVersion: SHARED_PACKAGE_VERSION,
    timestamp: new Date().toISOString(),
  })
})

app.listen(PORT, () => {
  console.log(`✅ API running on http://localhost:${PORT}`)
})

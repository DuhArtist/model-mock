import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { SHARED_PACKAGE_VERSION } from '@duhartist/shared'
import { prisma } from './lib/prisma.js'
import { authRouter } from './routes/auth.js'
import uploadsRouter from './routes/uploads.js'
import artworksRouter from './routes/artworks.js'
import musicRouter from './routes/music.js'
import contactRouter from './routes/contact.js'
import productsRouter from './routes/products.js'
import webhooksRouter from './routes/webhooks.js'  
import checkoutRouter from './routes/checkout.js'
import ordersRouter from './routes/orders.js'  

const app = express()
const PORT = Number(process.env.PORT ?? 3000)
const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

app.use(cors({ origin: allowedOrigins }))

app.use('/api/webhooks', webhooksRouter)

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

app.get('/api/debug/count', async (_req, res) => {
  try {
    const count = await prisma.artwork.count()
    res.json({ count })
  } catch (e: any) {
    res.status(500).json({ error: e.message, code: e.code })
  }
})

app.use('/api/auth', authRouter)
app.use('/api/uploads', uploadsRouter)
app.use('/api/artworks', artworksRouter)
app.use('/api/music-releases', musicRouter)
app.use('/api/contact', contactRouter)
app.use('/api/products', productsRouter)
app.use('/api/checkout', checkoutRouter)
app.use('/api/orders', ordersRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled route error:', err)
  res.status(500).json({
    error: 'Internal server error',
    message: err instanceof Error ? err.message : 'Unknown error',
  })
})

app.listen(PORT, () => {
  console.log(`✅ API running on http://localhost:${PORT}`)
})
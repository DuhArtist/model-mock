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
import collectionsRouter from './routes/collections.js'
import hueBarsRouter from './routes/hue-bars.js';
import { fanAuthRouter } from './routes/fan-auth.js';
import { subscriptionsRouter } from './routes/subscriptions.js';
import postsRouter from './routes/posts.js';


const app = express()
const PORT = Number(process.env.PORT ?? 3000)
const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))  // Key: strip trailing slash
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
app.use('/api/collections', collectionsRouter)
app.use('/api/music-releases', musicRouter)
app.use('/api/contact', contactRouter)
app.use('/api/products', productsRouter)
app.use('/api/checkout', checkoutRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/hue-bars', hueBarsRouter)
app.use('/api/fan-auth', fanAuthRouter)
app.use('/api/subscriptions', subscriptionsRouter)
app.use('/api/posts', postsRouter);


app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // Prisma unique-constraint violation — generic 409 fallback.
  // Routes that want a specific message (e.g. collections slug) still catch inline.
  if (err && typeof err === 'object' && (err as { code?: string }).code === 'P2002') {
    res.status(409).json({ error: 'A record with that unique value already exists' });
    return;
  }

  // reqParam() and similar helpers throw Error with .status set.
  const status =
    err && typeof err === 'object' && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (status >= 500) console.error('Unhandled route error:', err);

  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : (err as Error).message,
    ...(status >= 500 && {
      message: err instanceof Error ? err.message : 'Unknown error',
    }),
  });
});

app.listen(PORT, () => {
  console.log(`✅ API running on http://localhost:${PORT}`)
})

// ---------- Stale PendingCheckout prune (24h TTL) ----------
// Webhook deletes the row on success; abandoned checkouts leave rows behind.
// Hourly interval + one boot-time run so a restart doesn't wait a full day.
if (process.env.NODE_ENV === 'production') {
  const PENDING_CHECKOUT_TTL_HOURS = 24;
  const prune = async () => {
    try {
      const cutoff = new Date(Date.now() - PENDING_CHECKOUT_TTL_HOURS * 60 * 60 * 1000);
      const { count } = await prisma.pendingCheckout.deleteMany({
        where: { createdAt: { lt: cutoff } },
      });
      if (count > 0) console.log(`Pruned ${count} stale pending_checkout row(s)`);
    } catch (err) {
      console.error('PendingCheckout prune failed:', err);
    }
  };
  setInterval(prune, 60 * 60 * 1000);
  void prune();
}
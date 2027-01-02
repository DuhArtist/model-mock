import { Router } from 'express';
import Stripe from 'stripe';
import { prisma } from '../lib/prisma.js';
import { requireFanAuth, type FanAuthenticatedRequest } from '../middleware/fan-auth.js';
import crypto from 'crypto';

export const subscriptionsRouter = Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// GET /api/subscription-tiers — public
subscriptionsRouter.get('/tiers', async (_req, res, next) => {
  try {
    const tiers = await prisma.subscriptionTier.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });
    res.json({ tiers });
  } catch (err) {
    next(err);
  }
});

// POST /api/subscriptions/create-checkout — authenticated fan
subscriptionsRouter.post(
  '/create-checkout',
  requireFanAuth,
  async (req: FanAuthenticatedRequest, res, next) => {
    try {
      const { tierId } = req.body as { tierId?: string };
      if (!tierId) return res.status(400).json({ error: 'tierId is required' });

      const tier = await prisma.subscriptionTier.findUnique({ where: { id: tierId } });
      if (!tier || !tier.active) {
        return res.status(404).json({ error: 'Tier not found' });
      }

      const fan = req.fan!;
      const webUrl = process.env.WEB_URL ?? 'http://localhost:5173';

      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer_email: fan.email,
        customer_creation: 'always',
        line_items: [
          {
            price_data: {
              currency: 'usd',
              unit_amount: tier.priceCents,
              recurring: { interval: 'month', interval_count: tier.months },
              product_data: { name: `Ecosystem Subscription — ${tier.name}` },
            },
            quantity: 1,
          },
        ],
        metadata: { fanId: fan.id, tierId: tier.id, kind: 'subscription' },
        success_url: `${webUrl}/account?subscribed=1`,
        cancel_url: `${webUrl}/subscribe?cancelled=1`,
      });

      res.json({ url: session.url });
    } catch (err) {
      next(err);
    }
  },
);

// GET /api/subscriptions/me — authenticated fan
subscriptionsRouter.get(
  '/me',
  requireFanAuth,
  async (req: FanAuthenticatedRequest, res, next) => {
    try {
      const sub = await prisma.subscription.findFirst({
        where: { fanId: req.fan!.id, status: { in: ['ACTIVE', 'PAST_DUE'] } },
        orderBy: { createdAt: 'desc' },
        include: { tier: true },
      });
      res.json({ subscription: sub });
    } catch (err) {
      next(err);
    }
  },
);

// POST /api/subscriptions/cancel — authenticated fan
subscriptionsRouter.post(
  '/cancel',
  requireFanAuth,
  async (req: FanAuthenticatedRequest, res, next) => {
    try {
      const sub = await prisma.subscription.findFirst({
        where: { fanId: req.fan!.id, status: 'ACTIVE' },
      });
      if (!sub) return res.status(404).json({ error: 'No active subscription' });

      if (sub.stripeSubscriptionId.startsWith('free-')) {
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'CANCELLED' },
        });
        return res.json({ ok: true });
      }

      await stripe.subscriptions.update(sub.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

// POST /api/subscriptions/claim-free — authenticated fan claims the free tier
subscriptionsRouter.post(
  '/claim-free',
  requireFanAuth,
  async (req: FanAuthenticatedRequest, res, next) => {
    try {
      const freeTier = await prisma.subscriptionTier.findFirst({
        where: { priceCents: 0, active: true },
      });
      if (!freeTier) {
        return res.status(404).json({ error: 'No free tier available' });
      }

      // One active subscription per fan — if they already have one, return it.
      const existing = await prisma.subscription.findFirst({
        where: { fanId: req.fan!.id, status: 'ACTIVE' },
        include: { tier: true },
      });
      if (existing) {
        return res.json({ subscription: existing, alreadySubscribed: true });
      }

      const sub = await prisma.subscription.create({
        data: {
          fanId: req.fan!.id,
          tierId: freeTier.id,
          months: freeTier.months,
          stripeSubscriptionId: `free-${crypto.randomUUID()}`,
          stripeCustomerId: '',
          status: 'ACTIVE',
          priceCents: 0,
          currentPeriodEnd: new Date(Date.now() + freeTier.months * 30 * 24 * 60 * 60 * 1000),
        },
        include: { tier: true },
      });

      res.status(201).json({ subscription: sub });
    } catch (err) {
      next(err);
    }
  },
);
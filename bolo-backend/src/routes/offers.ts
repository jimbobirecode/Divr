import { Router, Response } from 'express';
import { z } from 'zod';
import { eq, and } from 'drizzle-orm';
import { db } from '../db/index';
import { offers, bolos } from '../db/schema/index';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../types/index';

const router = Router();

// Validation schemas
const createOfferSchema = z.object({
  fee: z.number().int().positive('Fee must be a positive number'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

/**
 * GET /api/bolos/:boloId/offers
 * Get all offers for a BOLO
 */
router.get('/bolos/:boloId/offers', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const boloId = parseInt(req.params.boloId, 10);

    // Check if BOLO exists
    const [bolo] = await db
      .select()
      .from(bolos)
      .where(eq(bolos.id, boloId))
      .limit(1);

    if (!bolo) {
      res.status(404).json({ error: 'BOLO not found' });
      return;
    }

    // Only BOLO owner can see all offers
    if (bolo.userId !== req.user.userId) {
      res.status(403).json({ error: 'Only the BOLO owner can view offers' });
      return;
    }

    const offersList = await db
      .select()
      .from(offers)
      .where(eq(offers.boloId, boloId))
      .orderBy(offers.createdAt);

    res.json({ offers: offersList });
  } catch (error) {
    console.error('Get offers error:', error);
    res.status(500).json({ error: 'Failed to fetch offers' });
  }
});

/**
 * POST /api/bolos/:boloId/offers
 * Create an offer for a BOLO (hunters only)
 */
router.post('/bolos/:boloId/offers', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (req.user.userType !== 'hunter') {
      res.status(403).json({ error: 'Only hunters can create offers' });
      return;
    }

    const boloId = parseInt(req.params.boloId, 10);

    // Check if BOLO exists and is active
    const [bolo] = await db
      .select()
      .from(bolos)
      .where(eq(bolos.id, boloId))
      .limit(1);

    if (!bolo) {
      res.status(404).json({ error: 'BOLO not found' });
      return;
    }

    if (bolo.status !== 'active') {
      res.status(400).json({ error: 'Cannot create offer for inactive BOLO' });
      return;
    }

    // Check if hunter already made an offer
    const [existingOffer] = await db
      .select()
      .from(offers)
      .where(and(eq(offers.boloId, boloId), eq(offers.hunterId, req.user.userId)))
      .limit(1);

    if (existingOffer) {
      res.status(400).json({ error: 'You have already made an offer for this BOLO' });
      return;
    }

    const validatedData = createOfferSchema.parse(req.body);

    // Validate fee is within BOLO price range
    if (validatedData.fee < bolo.minPrice || validatedData.fee > bolo.maxPrice) {
      res.status(400).json({
        error: `Fee must be between ${bolo.minPrice} and ${bolo.maxPrice}`
      });
      return;
    }

    const [newOffer] = await db
      .insert(offers)
      .values({
        boloId,
        hunterId: req.user.userId,
        fee: validatedData.fee,
        message: validatedData.message,
        status: 'pending',
      })
      .returning();

    res.status(201).json({ offer: newOffer });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
      return;
    }
    console.error('Create offer error:', error);
    res.status(500).json({ error: 'Failed to create offer' });
  }
});

/**
 * PATCH /api/offers/:id/accept
 * Accept an offer (BOLO owner only)
 */
router.patch('/:id/accept', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const offerId = parseInt(req.params.id, 10);

    // Get offer with BOLO details
    const [offer] = await db
      .select()
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1);

    if (!offer) {
      res.status(404).json({ error: 'Offer not found' });
      return;
    }

    // Get BOLO
    const [bolo] = await db
      .select()
      .from(bolos)
      .where(eq(bolos.id, offer.boloId))
      .limit(1);

    if (!bolo) {
      res.status(404).json({ error: 'BOLO not found' });
      return;
    }

    // Check if user is the BOLO owner
    if (bolo.userId !== req.user.userId) {
      res.status(403).json({ error: 'Only the BOLO owner can accept offers' });
      return;
    }

    // Check if offer is pending
    if (offer.status !== 'pending') {
      res.status(400).json({ error: 'Only pending offers can be accepted' });
      return;
    }

    // Update offer status
    const [updatedOffer] = await db
      .update(offers)
      .set({ status: 'accepted' })
      .where(eq(offers.id, offerId))
      .returning();

    res.json({ offer: updatedOffer });
  } catch (error) {
    console.error('Accept offer error:', error);
    res.status(500).json({ error: 'Failed to accept offer' });
  }
});

/**
 * PATCH /api/offers/:id/reject
 * Reject an offer (BOLO owner only)
 */
router.patch('/:id/reject', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const offerId = parseInt(req.params.id, 10);

    // Get offer with BOLO details
    const [offer] = await db
      .select()
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1);

    if (!offer) {
      res.status(404).json({ error: 'Offer not found' });
      return;
    }

    // Get BOLO
    const [bolo] = await db
      .select()
      .from(bolos)
      .where(eq(bolos.id, offer.boloId))
      .limit(1);

    if (!bolo) {
      res.status(404).json({ error: 'BOLO not found' });
      return;
    }

    // Check if user is the BOLO owner
    if (bolo.userId !== req.user.userId) {
      res.status(403).json({ error: 'Only the BOLO owner can reject offers' });
      return;
    }

    // Check if offer is pending
    if (offer.status !== 'pending') {
      res.status(400).json({ error: 'Only pending offers can be rejected' });
      return;
    }

    // Update offer status
    const [updatedOffer] = await db
      .update(offers)
      .set({ status: 'rejected' })
      .where(eq(offers.id, offerId))
      .returning();

    res.json({ offer: updatedOffer });
  } catch (error) {
    console.error('Reject offer error:', error);
    res.status(500).json({ error: 'Failed to reject offer' });
  }
});

export default router;

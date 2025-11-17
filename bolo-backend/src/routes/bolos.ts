import { Router, Response } from 'express';
import { z } from 'zod';
import { eq, and, like, or, sql, count } from 'drizzle-orm';
import { db } from '../db/index';
import { bolos, offers } from '../db/schema/index';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../types/index';

const router = Router();

// Validation schemas
const createBoloSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  category: z.string().min(1, 'Category is required'),
  minPrice: z.number().int().positive('Minimum price must be positive'),
  maxPrice: z.number().int().positive('Maximum price must be positive'),
  deadline: z.string().datetime().optional(),
});

const updateBoloSchema = z.object({
  title: z.string().min(5).optional(),
  description: z.string().min(20).optional(),
  category: z.string().min(1).optional(),
  minPrice: z.number().int().positive().optional(),
  maxPrice: z.number().int().positive().optional(),
  deadline: z.string().datetime().optional(),
  status: z.enum(['active', 'completed', 'cancelled']).optional(),
});

/**
 * GET /api/bolos
 * List BOLOs with filters (category, search, pagination)
 */
router.get('/', async (req, res: Response) => {
  try {
    const { category, search, page = '1', limit = '10', status = 'active' } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    // Build query conditions
    const conditions = [];

    if (status) {
      conditions.push(eq(bolos.status, status as any));
    }

    if (category) {
      conditions.push(eq(bolos.category, category as string));
    }

    if (search) {
      conditions.push(
        or(
          like(bolos.title, `%${search}%`),
          like(bolos.description, `%${search}%`)
        )
      );
    }

    // Fetch BOLOs with offer counts
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const bolosList = await db
      .select({
        id: bolos.id,
        userId: bolos.userId,
        title: bolos.title,
        description: bolos.description,
        category: bolos.category,
        minPrice: bolos.minPrice,
        maxPrice: bolos.maxPrice,
        deadline: bolos.deadline,
        status: bolos.status,
        createdAt: bolos.createdAt,
        offerCount: sql<number>`cast(count(${offers.id}) as int)`,
      })
      .from(bolos)
      .leftJoin(offers, eq(bolos.id, offers.boloId))
      .where(whereClause)
      .groupBy(bolos.id)
      .orderBy(bolos.createdAt)
      .limit(limitNum)
      .offset(offset);

    // Get total count
    const [{ total }] = await db
      .select({ total: count() })
      .from(bolos)
      .where(whereClause);

    res.json({
      bolos: bolosList,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get BOLOs error:', error);
    res.status(500).json({ error: 'Failed to fetch BOLOs' });
  }
});

/**
 * GET /api/bolos/:id
 * Get single BOLO with offer count
 */
router.get('/:id', async (req, res: Response) => {
  try {
    const boloId = parseInt(req.params.id, 10);

    const [bolo] = await db
      .select({
        id: bolos.id,
        userId: bolos.userId,
        title: bolos.title,
        description: bolos.description,
        category: bolos.category,
        minPrice: bolos.minPrice,
        maxPrice: bolos.maxPrice,
        deadline: bolos.deadline,
        status: bolos.status,
        createdAt: bolos.createdAt,
        offerCount: sql<number>`cast(count(${offers.id}) as int)`,
      })
      .from(bolos)
      .leftJoin(offers, eq(bolos.id, offers.boloId))
      .where(eq(bolos.id, boloId))
      .groupBy(bolos.id);

    if (!bolo) {
      res.status(404).json({ error: 'BOLO not found' });
      return;
    }

    res.json({ bolo });
  } catch (error) {
    console.error('Get BOLO error:', error);
    res.status(500).json({ error: 'Failed to fetch BOLO' });
  }
});

/**
 * POST /api/bolos
 * Create a new BOLO (seekers only)
 */
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (req.user.userType !== 'seeker') {
      res.status(403).json({ error: 'Only seekers can create BOLOs' });
      return;
    }

    const validatedData = createBoloSchema.parse(req.body);

    // Validate price range
    if (validatedData.maxPrice < validatedData.minPrice) {
      res.status(400).json({ error: 'Maximum price must be greater than minimum price' });
      return;
    }

    const [newBolo] = await db
      .insert(bolos)
      .values({
        userId: req.user.userId,
        title: validatedData.title,
        description: validatedData.description,
        category: validatedData.category,
        minPrice: validatedData.minPrice,
        maxPrice: validatedData.maxPrice,
        deadline: validatedData.deadline ? new Date(validatedData.deadline) : null,
        status: 'active',
      })
      .returning();

    res.status(201).json({ bolo: newBolo });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
      return;
    }
    console.error('Create BOLO error:', error);
    res.status(500).json({ error: 'Failed to create BOLO' });
  }
});

/**
 * PATCH /api/bolos/:id
 * Update BOLO (owner only)
 */
router.patch('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const boloId = parseInt(req.params.id, 10);

    // Check if BOLO exists and user is the owner
    const [existingBolo] = await db
      .select()
      .from(bolos)
      .where(eq(bolos.id, boloId))
      .limit(1);

    if (!existingBolo) {
      res.status(404).json({ error: 'BOLO not found' });
      return;
    }

    if (existingBolo.userId !== req.user.userId) {
      res.status(403).json({ error: 'You can only update your own BOLOs' });
      return;
    }

    const validatedData = updateBoloSchema.parse(req.body);

    // Validate price range if both are provided
    if (validatedData.minPrice && validatedData.maxPrice) {
      if (validatedData.maxPrice < validatedData.minPrice) {
        res.status(400).json({ error: 'Maximum price must be greater than minimum price' });
        return;
      }
    }

    const updateData: any = {};
    if (validatedData.title !== undefined) updateData.title = validatedData.title;
    if (validatedData.description !== undefined) updateData.description = validatedData.description;
    if (validatedData.category !== undefined) updateData.category = validatedData.category;
    if (validatedData.minPrice !== undefined) updateData.minPrice = validatedData.minPrice;
    if (validatedData.maxPrice !== undefined) updateData.maxPrice = validatedData.maxPrice;
    if (validatedData.deadline !== undefined) updateData.deadline = new Date(validatedData.deadline);
    if (validatedData.status !== undefined) updateData.status = validatedData.status;

    const [updatedBolo] = await db
      .update(bolos)
      .set(updateData)
      .where(eq(bolos.id, boloId))
      .returning();

    res.json({ bolo: updatedBolo });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
      return;
    }
    console.error('Update BOLO error:', error);
    res.status(500).json({ error: 'Failed to update BOLO' });
  }
});

/**
 * DELETE /api/bolos/:id
 * Delete BOLO (owner only)
 */
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const boloId = parseInt(req.params.id, 10);

    // Check if BOLO exists and user is the owner
    const [existingBolo] = await db
      .select()
      .from(bolos)
      .where(eq(bolos.id, boloId))
      .limit(1);

    if (!existingBolo) {
      res.status(404).json({ error: 'BOLO not found' });
      return;
    }

    if (existingBolo.userId !== req.user.userId) {
      res.status(403).json({ error: 'You can only delete your own BOLOs' });
      return;
    }

    await db.delete(bolos).where(eq(bolos.id, boloId));

    res.json({ message: 'BOLO deleted successfully' });
  } catch (error) {
    console.error('Delete BOLO error:', error);
    res.status(500).json({ error: 'Failed to delete BOLO' });
  }
});

export default router;

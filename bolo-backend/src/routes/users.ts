import { Router, Response } from 'express';
import { z } from 'zod';
import { eq, and, sql } from 'drizzle-orm';
import { db } from '../db/index';
import { users, offers } from '../db/schema/index';
import { authenticate } from '../middleware/auth';
import { AuthRequest } from '../types/index';

const router = Router();

// Validation schemas
const updateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  bio: z.string().max(500, 'Bio must be at most 500 characters').optional(),
  avatar: z.string().url('Avatar must be a valid URL').optional(),
});

/**
 * GET /api/users/:id
 * Get public user profile with stats
 */
router.get('/:id', async (req, res: Response) => {
  try {
    const userId = parseInt(req.params.id, 10);

    // Get user (without password)
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        userType: users.userType,
        verified: users.verified,
        bio: users.bio,
        avatar: users.avatar,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Get stats based on user type
    let stats = {};

    if (user.userType === 'hunter') {
      // Count completed offers (accepted or completed)
      const [hunterStats] = await db
        .select({
          totalOffers: sql<number>`cast(count(*) as int)`,
          acceptedOffers: sql<number>`cast(count(case when ${offers.status} in ('accepted', 'completed') then 1 end) as int)`,
        })
        .from(offers)
        .where(eq(offers.hunterId, userId));

      stats = {
        totalOffers: hunterStats.totalOffers,
        completedFinds: hunterStats.acceptedOffers,
        successRate: hunterStats.totalOffers > 0
          ? Math.round((hunterStats.acceptedOffers / hunterStats.totalOffers) * 100)
          : 0,
      };
    }

    res.json({
      user,
      stats,
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

/**
 * GET /api/users/hunters
 * List verified hunters with stats
 */
router.get('/', async (req, res: Response) => {
  try {
    const { page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    // Get verified hunters
    const huntersList = await db
      .select({
        id: users.id,
        name: users.name,
        bio: users.bio,
        avatar: users.avatar,
        verified: users.verified,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(and(eq(users.userType, 'hunter'), eq(users.verified, true)))
      .orderBy(users.createdAt)
      .limit(limitNum)
      .offset(offset);

    // Get stats for each hunter
    const huntersWithStats = await Promise.all(
      huntersList.map(async (hunter) => {
        const [stats] = await db
          .select({
            totalOffers: sql<number>`cast(count(*) as int)`,
            acceptedOffers: sql<number>`cast(count(case when ${offers.status} in ('accepted', 'completed') then 1 end) as int)`,
          })
          .from(offers)
          .where(eq(offers.hunterId, hunter.id));

        return {
          ...hunter,
          completedFinds: stats.acceptedOffers,
          successRate: stats.totalOffers > 0
            ? Math.round((stats.acceptedOffers / stats.totalOffers) * 100)
            : 0,
        };
      })
    );

    res.json({ hunters: huntersWithStats });
  } catch (error) {
    console.error('Get hunters error:', error);
    res.status(500).json({ error: 'Failed to fetch hunters' });
  }
});

/**
 * PATCH /api/users/me
 * Update own profile
 */
router.patch('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const validatedData = updateProfileSchema.parse(req.body);

    const updateData: any = {};
    if (validatedData.name !== undefined) updateData.name = validatedData.name;
    if (validatedData.bio !== undefined) updateData.bio = validatedData.bio;
    if (validatedData.avatar !== undefined) updateData.avatar = validatedData.avatar;

    if (Object.keys(updateData).length === 0) {
      res.status(400).json({ error: 'No update data provided' });
      return;
    }

    const [updatedUser] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, req.user.userId))
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        userType: users.userType,
        verified: users.verified,
        bio: users.bio,
        avatar: users.avatar,
        createdAt: users.createdAt,
      });

    res.json({ user: updatedUser });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
      return;
    }
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;

import { Router, Response } from 'express';
import { eq, count, sql } from 'drizzle-orm';
import { db } from '../db/index';
import { users, bolos, offers } from '../db/schema/index';
import { authenticate } from '../middleware/auth';
import { adminAuth } from '../middleware/adminAuth';
import { AuthRequest } from '../types/index';

const router = Router();

// All routes require authentication and admin authorization
router.use(authenticate);
router.use(adminAuth);

/**
 * GET /api/admin/users
 * List all users
 */
router.get('/users', async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '20', userType } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    let query = db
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
      .orderBy(users.createdAt)
      .limit(limitNum)
      .offset(offset);

    if (userType) {
      query = query.where(eq(users.userType, userType as any)) as any;
    }

    const usersList = await query;

    const [{ total }] = await db
      .select({ total: count() })
      .from(users)
      .where(userType ? eq(users.userType, userType as any) : undefined);

    res.json({
      users: usersList,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

/**
 * PATCH /api/admin/users/:id/verify
 * Verify a user (hunters)
 */
router.patch('/users/:id/verify', async (req: AuthRequest, res: Response) => {
  try {
    const userId = parseInt(req.params.id, 10);

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [updatedUser] = await db
      .update(users)
      .set({ verified: true })
      .where(eq(users.id, userId))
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
    console.error('Admin verify user error:', error);
    res.status(500).json({ error: 'Failed to verify user' });
  }
});

/**
 * PATCH /api/admin/users/:id/ban
 * Ban a user (set verified to false)
 */
router.patch('/users/:id/ban', async (req: AuthRequest, res: Response) => {
  try {
    const userId = parseInt(req.params.id, 10);

    // Prevent banning admins
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (user.userType === 'admin') {
      res.status(403).json({ error: 'Cannot ban admin users' });
      return;
    }

    const [updatedUser] = await db
      .update(users)
      .set({ verified: false })
      .where(eq(users.id, userId))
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
    console.error('Admin ban user error:', error);
    res.status(500).json({ error: 'Failed to ban user' });
  }
});

/**
 * GET /api/admin/bolos
 * List all BOLOs
 */
router.get('/bolos', async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '20', status } = req.query;
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    let query = db
      .select()
      .from(bolos)
      .orderBy(bolos.createdAt)
      .limit(limitNum)
      .offset(offset);

    if (status) {
      query = query.where(eq(bolos.status, status as any)) as any;
    }

    const bolosList = await query;

    const [{ total }] = await db
      .select({ total: count() })
      .from(bolos)
      .where(status ? eq(bolos.status, status as any) : undefined);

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
    console.error('Admin get BOLOs error:', error);
    res.status(500).json({ error: 'Failed to fetch BOLOs' });
  }
});

/**
 * DELETE /api/admin/bolos/:id
 * Delete any BOLO
 */
router.delete('/bolos/:id', async (req: AuthRequest, res: Response) => {
  try {
    const boloId = parseInt(req.params.id, 10);

    const [bolo] = await db
      .select()
      .from(bolos)
      .where(eq(bolos.id, boloId))
      .limit(1);

    if (!bolo) {
      res.status(404).json({ error: 'BOLO not found' });
      return;
    }

    await db.delete(bolos).where(eq(bolos.id, boloId));

    res.json({ message: 'BOLO deleted successfully' });
  } catch (error) {
    console.error('Admin delete BOLO error:', error);
    res.status(500).json({ error: 'Failed to delete BOLO' });
  }
});

/**
 * GET /api/admin/stats
 * Get platform statistics
 */
router.get('/stats', async (req: AuthRequest, res: Response) => {
  try {
    // User stats
    const [userStats] = await db
      .select({
        totalUsers: sql<number>`cast(count(*) as int)`,
        totalSeekers: sql<number>`cast(count(case when ${users.userType} = 'seeker' then 1 end) as int)`,
        totalHunters: sql<number>`cast(count(case when ${users.userType} = 'hunter' then 1 end) as int)`,
        verifiedHunters: sql<number>`cast(count(case when ${users.userType} = 'hunter' and ${users.verified} = true then 1 end) as int)`,
      })
      .from(users);

    // BOLO stats
    const [boloStats] = await db
      .select({
        totalBolos: sql<number>`cast(count(*) as int)`,
        activeBolos: sql<number>`cast(count(case when ${bolos.status} = 'active' then 1 end) as int)`,
        completedBolos: sql<number>`cast(count(case when ${bolos.status} = 'completed' then 1 end) as int)`,
        cancelledBolos: sql<number>`cast(count(case when ${bolos.status} = 'cancelled' then 1 end) as int)`,
      })
      .from(bolos);

    // Offer stats
    const [offerStats] = await db
      .select({
        totalOffers: sql<number>`cast(count(*) as int)`,
        pendingOffers: sql<number>`cast(count(case when ${offers.status} = 'pending' then 1 end) as int)`,
        acceptedOffers: sql<number>`cast(count(case when ${offers.status} = 'accepted' then 1 end) as int)`,
        completedOffers: sql<number>`cast(count(case when ${offers.status} = 'completed' then 1 end) as int)`,
      })
      .from(offers);

    res.json({
      users: userStats,
      bolos: boloStats,
      offers: offerStats,
    });
  } catch (error) {
    console.error('Admin get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;

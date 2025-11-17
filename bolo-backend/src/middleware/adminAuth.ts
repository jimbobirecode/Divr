import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types/index';

/**
 * Admin authorization middleware
 * Must be used after authenticate middleware
 * Checks if user has admin role
 */
export function adminAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  if (req.user.userType !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }

  next();
}

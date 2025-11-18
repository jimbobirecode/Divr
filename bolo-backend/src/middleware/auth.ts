import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types/index';
import { verifyToken } from '../utils/password';

/**
 * Authentication middleware
 * Extracts and verifies JWT from Authorization Bearer token
 * Attaches userId and userType to req.user
 */
export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const decoded = verifyToken(token);

    if (!decoded) {
      res.status(401).json({ error: 'Invalid or expired token' });
      return;
    }

    req.user = {
      userId: decoded.userId,
      userType: decoded.userType as 'seeker' | 'hunter' | 'admin',
    };

    next();
  } catch (error) {
    res.status(401).json({ error: 'Authentication failed' });
  }
}

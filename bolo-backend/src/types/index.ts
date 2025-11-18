import { Request } from 'express';
import { users, bolos, offers, messages } from '../db/schema/index';

// Database types inferred from schema
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type BOLO = typeof bolos.$inferSelect;
export type NewBOLO = typeof bolos.$inferInsert;

export type Offer = typeof offers.$inferSelect;
export type NewOffer = typeof offers.$inferInsert;

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;

// User types
export type UserType = 'seeker' | 'hunter' | 'admin';
export type BOLOStatus = 'active' | 'completed' | 'cancelled';
export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'completed';

// Auth request type with user attached
export interface AuthRequest extends Request {
  user?: {
    userId: number;
    userType: UserType;
  };
}

// Public user profile (without password)
export type PublicUser = Omit<User, 'password'>;

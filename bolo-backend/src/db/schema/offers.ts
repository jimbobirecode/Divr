import { pgTable, serial, integer, text, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { bolos } from './bolos';
import { users } from './users';

export const offerStatusEnum = pgEnum('offer_status', ['pending', 'accepted', 'rejected', 'completed']);

export const offers = pgTable('offers', {
  id: serial('id').primaryKey(),
  boloId: integer('bolo_id').notNull().references(() => bolos.id, { onDelete: 'cascade' }),
  hunterId: integer('hunter_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  fee: integer('fee').notNull(),
  message: text('message').notNull(),
  status: offerStatusEnum('status').notNull().default('pending'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

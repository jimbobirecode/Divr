import { pgTable, serial, integer, text, timestamp } from 'drizzle-orm/pg-core';
import { bolos } from './bolos';
import { users } from './users';

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  boloId: integer('bolo_id').notNull().references(() => bolos.id, { onDelete: 'cascade' }),
  senderId: integer('sender_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  receiverId: integer('receiver_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

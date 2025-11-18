import { pgTable, serial, text, boolean, timestamp, pgEnum } from 'drizzle-orm/pg-core';

export const userTypeEnum = pgEnum('user_type', ['seeker', 'hunter', 'admin']);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  name: text('name').notNull(),
  userType: userTypeEnum('user_type').notNull().default('seeker'),
  verified: boolean('verified').notNull().default(false),
  bio: text('bio'),
  avatar: text('avatar'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

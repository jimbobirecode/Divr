import { relations } from 'drizzle-orm';
import { users, userTypeEnum } from './users';
import { bolos, boloStatusEnum } from './bolos';
import { offers, offerStatusEnum } from './offers';
import { messages } from './messages';

// User relations
export const usersRelations = relations(users, ({ many }) => ({
  bolos: many(bolos),
  offers: many(offers),
  sentMessages: many(messages, { relationName: 'sender' }),
  receivedMessages: many(messages, { relationName: 'receiver' }),
}));

// BOLO relations
export const bolosRelations = relations(bolos, ({ one, many }) => ({
  user: one(users, {
    fields: [bolos.userId],
    references: [users.id],
  }),
  offers: many(offers),
  messages: many(messages),
}));

// Offer relations
export const offersRelations = relations(offers, ({ one }) => ({
  bolo: one(bolos, {
    fields: [offers.boloId],
    references: [bolos.id],
  }),
  hunter: one(users, {
    fields: [offers.hunterId],
    references: [users.id],
  }),
}));

// Message relations
export const messagesRelations = relations(messages, ({ one }) => ({
  bolo: one(bolos, {
    fields: [messages.boloId],
    references: [bolos.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
    relationName: 'sender',
  }),
  receiver: one(users, {
    fields: [messages.receiverId],
    references: [users.id],
    relationName: 'receiver',
  }),
}));

// Export all schemas and enums
export { users, userTypeEnum } from './users';
export { bolos, boloStatusEnum } from './bolos';
export { offers, offerStatusEnum } from './offers';
export { messages } from './messages';

import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const queuedReviewsTable = pgTable("queued_reviews", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  credentialId: integer("credential_id").notNull(),
  riskTier: text("risk_tier").notNull(),
  cognitiveState: text("cognitive_state").notNull(),
  queuedAt: timestamp("queued_at").notNull().defaultNow(),
});

export const insertQueuedReviewSchema = createInsertSchema(queuedReviewsTable).omit({
  id: true,
  queuedAt: true,
});

export type InsertQueuedReview = z.infer<typeof insertQueuedReviewSchema>;
export type QueuedReview = typeof queuedReviewsTable.$inferSelect;

import { pgTable, serial, real, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const behaviorSamplesTable = pgTable("behavior_samples", {
  id: serial("id").primaryKey(),
  typingSpeed: real("typing_speed").notNull(),
  errorCount: integer("error_count").notNull(),
  reactionTimeMs: real("reaction_time_ms").notNull(),
  mouseJitter: real("mouse_jitter").notNull(),
  sampledAt: timestamp("sampled_at").notNull().defaultNow(),
});

export const insertBehaviorSampleSchema = createInsertSchema(behaviorSamplesTable).omit({
  id: true,
  sampledAt: true,
});

export type InsertBehaviorSample = z.infer<typeof insertBehaviorSampleSchema>;
export type BehaviorSample = typeof behaviorSamplesTable.$inferSelect;

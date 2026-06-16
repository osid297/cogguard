import { pgTable, serial, text, timestamp, real, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const siteAnalysesTable = pgTable("site_analyses", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  riskTier: text("risk_tier").notNull(),
  riskScore: real("risk_score").notNull(),
  factors: jsonb("factors").notNull().$type<Array<{ name: string; impact: number; description: string }>>(),
  checkedAt: timestamp("checked_at").notNull().defaultNow(),
});

export const insertSiteAnalysisSchema = createInsertSchema(siteAnalysesTable).omit({
  id: true,
  checkedAt: true,
});

export type InsertSiteAnalysis = z.infer<typeof insertSiteAnalysisSchema>;
export type SiteAnalysis = typeof siteAnalysesTable.$inferSelect;

import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { credentialsTable, siteAnalysesTable, queuedReviewsTable, activityLogTable } from "@workspace/db";
import { sql, desc } from "drizzle-orm";
import { getCurrentState } from "../lib/cognitiveEstimator.js";

export const statsRouter = Router();

// GET /api/stats
statsRouter.get("/stats", async (_req: Request, res: Response) => {
  const [credCount] = await db.select({ count: sql<number>`count(*)::int` }).from(credentialsTable);
  const [checksCount] = await db.select({ count: sql<number>`count(*)::int` }).from(siteAnalysesTable);
  const [queueCount] = await db.select({ count: sql<number>`count(*)::int` }).from(queuedReviewsTable);

  // Risk distribution
  const riskRows = await db.select({
    riskTier: credentialsTable.riskTier,
    count: sql<number>`count(*)::int`,
  }).from(credentialsTable).groupBy(credentialsTable.riskTier);

  const riskDistribution = { Low: 0, Medium: 0, High: 0, Critical: 0 };
  for (const row of riskRows) {
    const tier = row.riskTier as keyof typeof riskDistribution;
    if (tier in riskDistribution) riskDistribution[tier] = row.count;
  }

  // Recent activity
  const activityRows = await db.select().from(activityLogTable)
    .orderBy(desc(activityLogTable.timestamp))
    .limit(10);

  const cogState = getCurrentState();

  res.json({
    totalCredentials: credCount.count,
    riskDistribution,
    totalSiteChecks: checksCount.count,
    currentCognitiveState: cogState.state,
    queuedReviewsCount: queueCount.count,
    recentActivity: activityRows.map(r => ({
      type: r.type,
      description: r.description,
      timestamp: r.timestamp.toISOString(),
    })),
  });
});

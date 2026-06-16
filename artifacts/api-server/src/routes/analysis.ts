import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { siteAnalysesTable, credentialsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { AnalyzeSiteBody } from "@workspace/api-zod";
import { classifySite } from "../lib/siteClassifier.js";
import { addActivityLog } from "./activity.js";

export const analysisRouter = Router();

// POST /api/analyze-site
analysisRouter.post("/analyze-site", async (req: Request, res: Response) => {
  const parsed = AnalyzeSiteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { url } = parsed.data;
  const result = classifySite(url);

  const [row] = await db.insert(siteAnalysesTable).values({
    url,
    riskTier: result.riskTier,
    riskScore: result.riskScore,
    factors: result.factors,
  }).returning();

  // Also update any matching credential's risk tier
  try {
    const hostname = new URL(url.includes("://") ? url : `https://${url}`).hostname;
    const creds = await db.select().from(credentialsTable);
    for (const cred of creds) {
      try {
        const credHost = new URL(cred.siteUrl.includes("://") ? cred.siteUrl : `https://${cred.siteUrl}`).hostname;
        if (credHost === hostname) {
          await db.update(credentialsTable)
            .set({ riskTier: result.riskTier, updatedAt: new Date() })
            .where(eq(credentialsTable.id, cred.id));
        }
      } catch { /* skip malformed URLs */ }
    }
  } catch { /* skip URL parse errors */ }

  await addActivityLog("site_checked", `Analyzed ${url} → ${result.riskTier} (score: ${result.riskScore})`);

  res.json({
    id: row.id,
    url: row.url,
    riskTier: row.riskTier,
    riskScore: row.riskScore,
    factors: row.factors,
    checkedAt: row.checkedAt.toISOString(),
  });
});

// GET /api/recent-checks
analysisRouter.get("/recent-checks", async (_req: Request, res: Response) => {
  const rows = await db.select().from(siteAnalysesTable)
    .orderBy(desc(siteAnalysesTable.checkedAt))
    .limit(20);

  res.json(rows.map(r => ({
    id: r.id,
    url: r.url,
    riskTier: r.riskTier,
    riskScore: r.riskScore,
    factors: r.factors,
    checkedAt: r.checkedAt.toISOString(),
  })));
});

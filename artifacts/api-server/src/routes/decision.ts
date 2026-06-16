import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { queuedReviewsTable, credentialsTable, siteAnalysesTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { EvaluateDecisionBody } from "@workspace/api-zod";
import { classifySite } from "../lib/siteClassifier.js";
import { getCurrentState } from "../lib/cognitiveEstimator.js";
import { evaluate, RiskTier, CognitiveState } from "../lib/decisionMatrix.js";
import { addActivityLog } from "./activity.js";

export const decisionRouter = Router();

// POST /api/decision
decisionRouter.post("/decision", async (req: Request, res: Response) => {
  const parsed = EvaluateDecisionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { url, credentialId } = parsed.data;

  // Get current site risk (analyze live or use cached recent result)
  const classification = classifySite(url);
  const cogState = getCurrentState();

  const decision = evaluate(
    classification.riskTier as RiskTier,
    cogState.state as CognitiveState,
  );

  // If queued, persist to DB for review later
  if (decision.action === "queue") {
    await db.insert(queuedReviewsTable).values({
      url,
      credentialId,
      riskTier: classification.riskTier,
      cognitiveState: cogState.state,
    });
  }

  await addActivityLog(
    "decision_made",
    `Decision for ${url}: ${decision.action.toUpperCase()} (${classification.riskTier} risk, ${cogState.state} state)`,
  );

  res.json({
    action: decision.action,
    reason: decision.reason,
    riskTier: classification.riskTier,
    cognitiveState: cogState.state,
    cooldownSeconds: decision.cooldownSeconds,
    url,
  });
});

// GET /api/queued-reviews
decisionRouter.get("/queued-reviews", async (_req: Request, res: Response) => {
  const rows = await db.select().from(queuedReviewsTable)
    .orderBy(desc(queuedReviewsTable.queuedAt))
    .limit(50);

  res.json(rows.map(r => ({
    id: r.id,
    url: r.url,
    credentialId: r.credentialId,
    riskTier: r.riskTier,
    cognitiveState: r.cognitiveState,
    queuedAt: r.queuedAt.toISOString(),
  })));
});

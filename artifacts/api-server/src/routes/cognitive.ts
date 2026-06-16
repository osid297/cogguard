import { Router, Request, Response } from "express";
import { SubmitBehaviorSampleBody } from "@workspace/api-zod";
import { addSample, getCurrentState } from "../lib/cognitiveEstimator.js";
import { addActivityLog } from "./activity.js";

export const cognitiveRouter = Router();

// GET /api/cognitive-state
cognitiveRouter.get("/cognitive-state", (_req: Request, res: Response) => {
  const state = getCurrentState();
  res.json({
    state: state.state,
    confidence: state.confidence,
    sampleCount: state.sampleCount,
    metrics: state.metrics,
    updatedAt: new Date().toISOString(),
  });
});

// POST /api/behavior-sample
cognitiveRouter.post("/behavior-sample", async (req: Request, res: Response) => {
  const parsed = SubmitBehaviorSampleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  addSample({
    typingSpeed: parsed.data.typingSpeed,
    errorCount: parsed.data.errorCount,
    reactionTimeMs: parsed.data.reactionTimeMs,
    mouseJitter: parsed.data.mouseJitter,
  });

  const state = getCurrentState();

  await addActivityLog(
    "cognitive_update",
    `Cognitive state updated to ${state.state} (confidence: ${(state.confidence * 100).toFixed(0)}%)`,
  );

  res.json({
    state: state.state,
    confidence: state.confidence,
    sampleCount: state.sampleCount,
    metrics: state.metrics,
    updatedAt: new Date().toISOString(),
  });
});

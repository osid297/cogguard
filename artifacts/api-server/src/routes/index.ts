import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import { vaultRouter } from "./vault.js";
import { analysisRouter } from "./analysis.js";
import { cognitiveRouter } from "./cognitive.js";
import { decisionRouter } from "./decision.js";
import { statsRouter } from "./stats.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(vaultRouter);
router.use(analysisRouter);
router.use(cognitiveRouter);
router.use(decisionRouter);
router.use(statsRouter);

export default router;

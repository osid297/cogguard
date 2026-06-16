/**
 * Decision Matrix Engine
 *
 * Combines the Site Risk Tier (Component 2) and the Cognitive State
 * (Component 3) to produce a concrete action recommendation.
 *
 * Decision table:
 *
 * Cognitive \ Risk | Low      | Medium   | High     | Critical
 * -----------------+----------+----------+----------+---------
 * Fresh            | allow    | allow    | warn     | block
 * Routine          | allow    | warn     | warn     | block
 * Fatigued         | warn     | warn     | block    | block+queue
 *
 * When an action is "queue", the request is also stored for deferred review.
 *
 * A 120-second cool-down is added for "block" decisions when the user is Fatigued
 * to disrupt the "quick and careless transaction" moment attackers exploit.
 */

export type RiskTier = "Low" | "Medium" | "High" | "Critical";
export type CognitiveState = "Fresh" | "Routine" | "Fatigued";
export type Action = "allow" | "warn" | "block" | "queue";

interface DecisionOutput {
  action: Action;
  reason: string;
  cooldownSeconds: number | null;
}

const MATRIX: Record<CognitiveState, Record<RiskTier, Action>> = {
  Fresh:   { Low: "allow", Medium: "allow", High: "warn",  Critical: "block" },
  Routine: { Low: "allow", Medium: "warn",  High: "warn",  Critical: "block" },
  Fatigued:{ Low: "warn",  Medium: "warn",  High: "block", Critical: "queue" },
};

const REASONS: Record<Action, string> = {
  allow: "Risk level and cognitive state are both within safe operating parameters. Autofill proceeds normally.",
  warn:  "Elevated risk or reduced alertness detected. Proceeding after user acknowledgment is recommended.",
  block: "High site risk combined with reduced cognitive state. Autofill is blocked to prevent credential exposure to potential phishing.",
  queue: "Critical site risk while user is fatigued. Request queued for review when the user is more alert.",
};

export function evaluate(riskTier: RiskTier, cognitiveState: CognitiveState): DecisionOutput {
  const action = MATRIX[cognitiveState][riskTier];

  let cooldownSeconds: number | null = null;
  if (action === "block" && cognitiveState === "Fatigued") {
    cooldownSeconds = 120; // 2-minute cool-down period
  } else if (action === "queue") {
    cooldownSeconds = 300; // 5-minute queue delay for Critical + Fatigued
  }

  return { action, reason: REASONS[action], cooldownSeconds };
}

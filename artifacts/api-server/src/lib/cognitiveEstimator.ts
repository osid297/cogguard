/**
 * Cognitive Load Estimator
 *
 * Builds a per-session behavioral baseline during onboarding, then
 * classifies the user's current state into: Fresh | Routine | Fatigued.
 *
 * Behavioral features collected (all locally, never leaving the device):
 *   - Typing speed (WPM)
 *   - Error rate (errors per keystroke)
 *   - Reaction time (ms between page interaction and first keypress)
 *   - Mouse jitter (mean angular velocity of mouse movement)
 *
 * Classification approach:
 *   Computes a z-score for each metric against the rolling session baseline.
 *   A positive composite z-score (slower, more errors, more jitter) indicates
 *   cognitive fatigue; a negative score indicates Fresh/heightened alertness.
 *
 * References concept: OODA loop disruption under fatigue (Boyd, 1976).
 */

export interface BehaviorSample {
  typingSpeed: number;
  errorCount: number;
  reactionTimeMs: number;
  mouseJitter: number;
}

export interface CognitiveMetrics {
  avgTypingSpeed: number;
  errorRate: number;
  avgReactionTime: number;
  mouseJitter: number;
}

export type CognitiveStateLabel = "Fresh" | "Routine" | "Fatigued";

export interface CognitiveStateResult {
  state: CognitiveStateLabel;
  confidence: number;
  sampleCount: number;
  metrics: CognitiveMetrics;
}

interface SessionState {
  samples: BehaviorSample[];
}

// In-memory session state (per process — demo scope)
const session: SessionState = { samples: [] };

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function stddev(values: number[], avg: number): number {
  if (values.length < 2) return 1;
  const variance = values.reduce((acc, v) => acc + (v - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance) || 1;
}

export function addSample(sample: BehaviorSample): void {
  session.samples.push(sample);
  // Keep rolling window of last 50 samples
  if (session.samples.length > 50) session.samples.shift();
}

export function getCurrentState(): CognitiveStateResult {
  const samples = session.samples;

  if (samples.length === 0) {
    return {
      state: "Fresh",
      confidence: 0.5,
      sampleCount: 0,
      metrics: { avgTypingSpeed: 0, errorRate: 0, avgReactionTime: 0, mouseJitter: 0 },
    };
  }

  const typingSpeeds = samples.map(s => s.typingSpeed);
  const errorRates = samples.map(s => s.errorCount);
  const reactionTimes = samples.map(s => s.reactionTimeMs);
  const jitters = samples.map(s => s.mouseJitter);

  const avgTypingSpeed = mean(typingSpeeds);
  const avgErrorRate = mean(errorRates);
  const avgReactionTime = mean(reactionTimes);
  const avgMouseJitter = mean(jitters);

  // Need baseline (first half of samples) vs recent (second half)
  const minBaseline = 5;
  let compositeZ = 0;

  if (samples.length >= minBaseline) {
    const half = Math.floor(samples.length / 2);
    const baselineSamples = samples.slice(0, half);
    const recentSamples = samples.slice(half);

    const baselineMetrics = {
      typingSpeed: mean(baselineSamples.map(s => s.typingSpeed)),
      errorCount: mean(baselineSamples.map(s => s.errorCount)),
      reactionTimeMs: mean(baselineSamples.map(s => s.reactionTimeMs)),
      mouseJitter: mean(baselineSamples.map(s => s.mouseJitter)),
    };

    const recentMetrics = {
      typingSpeed: mean(recentSamples.map(s => s.typingSpeed)),
      errorCount: mean(recentSamples.map(s => s.errorCount)),
      reactionTimeMs: mean(recentSamples.map(s => s.reactionTimeMs)),
      mouseJitter: mean(recentSamples.map(s => s.mouseJitter)),
    };

    const stdTyping = stddev(baselineSamples.map(s => s.typingSpeed), baselineMetrics.typingSpeed);
    const stdError = stddev(baselineSamples.map(s => s.errorCount), baselineMetrics.errorCount);
    const stdReaction = stddev(baselineSamples.map(s => s.reactionTimeMs), baselineMetrics.reactionTimeMs);
    const stdJitter = stddev(baselineSamples.map(s => s.mouseJitter), baselineMetrics.mouseJitter);

    // Positive z = degraded vs baseline (fatigue signal)
    const zTyping = -(recentMetrics.typingSpeed - baselineMetrics.typingSpeed) / stdTyping;   // slower = higher z
    const zError = (recentMetrics.errorCount - baselineMetrics.errorCount) / stdError;         // more errors = higher z
    const zReaction = (recentMetrics.reactionTimeMs - baselineMetrics.reactionTimeMs) / stdReaction; // slower = higher z
    const zJitter = (recentMetrics.mouseJitter - baselineMetrics.mouseJitter) / stdJitter;     // more jitter = higher z

    compositeZ = (zTyping + zError * 1.5 + zReaction + zJitter) / 4;
  }

  let state: CognitiveStateLabel;
  let confidence: number;

  if (samples.length < minBaseline) {
    state = "Fresh";
    confidence = 0.45 + (samples.length / minBaseline) * 0.2;
  } else if (compositeZ > 1.0) {
    state = "Fatigued";
    confidence = Math.min(0.55 + Math.abs(compositeZ) * 0.15, 0.95);
  } else if (compositeZ < -0.5) {
    state = "Fresh";
    confidence = Math.min(0.60 + Math.abs(compositeZ) * 0.15, 0.95);
  } else {
    state = "Routine";
    confidence = 0.65 - Math.abs(compositeZ) * 0.1;
  }

  return {
    state,
    confidence: parseFloat(confidence.toFixed(3)),
    sampleCount: samples.length,
    metrics: {
      avgTypingSpeed: parseFloat(avgTypingSpeed.toFixed(1)),
      errorRate: parseFloat(avgErrorRate.toFixed(3)),
      avgReactionTime: parseFloat(avgReactionTime.toFixed(1)),
      mouseJitter: parseFloat(avgMouseJitter.toFixed(3)),
    },
  };
}

import { useEffect, useRef, useCallback } from "react";

interface BehaviorSample {
  typingSpeed: number;
  errorCount: number;
  reactionTimeMs: number;
  mouseJitter: number;
}

interface CaptureState {
  keystrokes: number;
  errors: number;
  sessionStart: number;
  lastKeyTime: number | null;
  mousePositions: Array<{ x: number; y: number; t: number }>;
  pageLoadTime: number;
  firstInteractionTime: number | null;
}

const SUBMIT_INTERVAL_MS = 30_000;
const MIN_KEYSTROKES = 10;

export function useBehavioralCapture(
  onSample: (sample: BehaviorSample) => void
) {
  const state = useRef<CaptureState>({
    keystrokes: 0,
    errors: 0,
    sessionStart: Date.now(),
    lastKeyTime: null,
    mousePositions: [],
    pageLoadTime: Date.now(),
    firstInteractionTime: null,
  });

  const computeMouseJitter = useCallback(
    (positions: Array<{ x: number; y: number; t: number }>): number => {
      if (positions.length < 3) return 0;
      let totalAngleDelta = 0;
      let count = 0;
      for (let i = 2; i < positions.length; i++) {
        const dx1 = positions[i - 1].x - positions[i - 2].x;
        const dy1 = positions[i - 1].y - positions[i - 2].y;
        const dx2 = positions[i].x - positions[i - 1].x;
        const dy2 = positions[i].y - positions[i - 1].y;
        const angle1 = Math.atan2(dy1, dx1);
        const angle2 = Math.atan2(dy2, dx2);
        let delta = Math.abs(angle2 - angle1);
        if (delta > Math.PI) delta = 2 * Math.PI - delta;
        totalAngleDelta += delta;
        count++;
      }
      const avgDelta = count > 0 ? totalAngleDelta / count : 0;
      return Math.min(avgDelta / Math.PI, 1);
    },
    []
  );

  const flush = useCallback(() => {
    const s = state.current;
    if (s.keystrokes < MIN_KEYSTROKES) return;

    const elapsedMinutes =
      (Date.now() - s.sessionStart) / 1000 / 60;
    const typingSpeed =
      elapsedMinutes > 0
        ? Math.round((s.keystrokes / 5) / elapsedMinutes)
        : 0;

    const reactionTimeMs =
      s.firstInteractionTime !== null
        ? Math.round(s.firstInteractionTime - s.pageLoadTime)
        : 300;

    const mouseJitter = computeMouseJitter(s.mousePositions.slice(-60));

    onSample({
      typingSpeed: Math.max(1, Math.min(200, typingSpeed)),
      errorCount: s.errors,
      reactionTimeMs: Math.max(50, Math.min(5000, reactionTimeMs)),
      mouseJitter: Math.max(0, Math.min(1, mouseJitter)),
    });

    state.current = {
      keystrokes: 0,
      errors: 0,
      sessionStart: Date.now(),
      lastKeyTime: null,
      mousePositions: [],
      pageLoadTime: Date.now(),
      firstInteractionTime: null,
    };
  }, [computeMouseJitter, onSample]);

  useEffect(() => {
    const s = state.current;

    function onKeyDown(e: KeyboardEvent) {
      const now = Date.now();
      if (s.firstInteractionTime === null) {
        s.firstInteractionTime = now;
      }
      if (e.key !== "Backspace" && e.key !== "Delete" && e.key.length === 1) {
        s.keystrokes++;
      }
      if (e.key === "Backspace") {
        s.errors++;
      }
      s.lastKeyTime = now;
    }

    function onMouseMove(e: MouseEvent) {
      s.mousePositions.push({ x: e.clientX, y: e.clientY, t: Date.now() });
      if (s.mousePositions.length > 120) {
        s.mousePositions.splice(0, s.mousePositions.length - 120);
      }
      if (s.firstInteractionTime === null) {
        s.firstInteractionTime = Date.now();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const interval = setInterval(flush, SUBMIT_INTERVAL_MS);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousemove", onMouseMove);
      clearInterval(interval);
    };
  }, [flush]);
}

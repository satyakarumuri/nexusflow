import { useEffect, useRef, useState } from 'react';

/**
 * Smoothly animates numeric values from their previous value to the target value.
 */
export function AnimatedNumber({ value = 0, durationMs = 550 }) {
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(numericTarget);
  const prevRef = useRef(numericTarget);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = numericTarget;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    function frame(now) {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      const next = Math.round(startVal + (endVal - startVal) * eased);
      setDisplay(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        prevRef.current = endVal;
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [durationMs, numericTarget]);

  return <>{display.toLocaleString()}</>;
}

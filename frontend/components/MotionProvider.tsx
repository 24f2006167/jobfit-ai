'use client';

import { useEffect, useState } from 'react';
import { MotionConfig, animate, useReducedMotion } from 'framer-motion';

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 30,
  mass: 0.75,
};

export const SPRING_TACTILE = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 26,
  mass: 0.6,
};

export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function AnimatedNumber({
  value,
  duration = 0.75,
}: {
  value: number;
  duration?: number;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (prefersReduced) return;
    const controls = animate(0, value, {
      duration,
      ease: EASE_EDITORIAL,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, duration, prefersReduced]);

  return <>{prefersReduced ? Math.round(value) : display}</>;
}

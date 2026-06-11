/**
 * ScoreReveal.tsx
 *
 * Animated score reveal: the overall score counts up while the grade ring
 * draws in, then settles. One tasteful moment of motion — the rest of the
 * report UI should stay calm.
 *
 * Usage:
 *   <ScoreReveal score={87} grade="B+" size={160} />
 */

import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'motion/react';

interface ScoreRevealProps {
  score: number;       // 0–100
  grade?: string;      // e.g. "A", "B+"
  size?: number;       // px, default 160
  strokeWidth?: number;
  /** Called once the animation completes */
  onRevealComplete?: () => void;
}

function gradeColor(score: number): string {
  if (score >= 90) return '#22c55e';
  if (score >= 75) return '#6366f1';
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}

export default function ScoreReveal({
  score,
  grade,
  size = 160,
  strokeWidth = 8,
  onRevealComplete,
}: ScoreRevealProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const progressMotion = useMotionValue(0);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);

  const radius = (size / 2) - strokeWidth - 4;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = useTransform(
    progressMotion,
    [0, 100],
    [circumference, circumference - (score / 100) * circumference],
  );

  const color = gradeColor(score);

  useEffect(() => {
    // Slight delay so the ring enters the viewport first
    const t = setTimeout(() => {
      // Count-up the number
      let frame = 0;
      const duration = 1400; // ms
      const start = performance.now();

      const tick = (now: number) => {
        const elapsed = now - start;
        const t = Math.min(elapsed / duration, 1);
        // Ease-out cubic
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplayScore(Math.round(eased * score));
        if (t < 1) {
          frame = requestAnimationFrame(tick);
        } else {
          setDisplayScore(score);
          setRevealed(true);
          onRevealComplete?.();
        }
      };
      frame = requestAnimationFrame(tick);

      // Animate the ring simultaneously
      animRef.current = animate(progressMotion, 100, {
        duration: 1.4,
        ease: [0.16, 1, 0.3, 1],
      });

      return () => cancelAnimationFrame(frame);
    }, 300);

    return () => {
      clearTimeout(t);
      animRef.current?.stop();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`Score: ${score}${grade ? `, Grade: ${grade}` : ''}`}
      role="img"
    >
      {/* Track ring */}
      <svg
        width={size}
        height={size}
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          style={{ strokeDashoffset: dashOffset }}
        />
      </svg>

      {/* Score number + grade */}
      <div className="flex flex-col items-center select-none">
        <motion.span
          className="font-bold font-mono leading-none"
          style={{
            fontSize: size * 0.28,
            color,
            // Subtle scale-in on reveal
            scale: revealed ? 1 : 0.92,
            transition: 'scale 300ms cubic-bezier(0.16,1,0.3,1)',
          }}
        >
          {displayScore}
        </motion.span>
        {grade && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={revealed ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="text-xs font-semibold mt-0.5 uppercase tracking-wider"
            style={{ color: 'rgba(255,255,255,0.4)' }}
          >
            {grade}
          </motion.span>
        )}
      </div>
    </div>
  );
}

import {
  forwardRef,
  useCallback,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent,
} from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  type HTMLMotionProps,
} from 'motion/react';
import { cn } from '@/lib/utils';

export interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  /** Override radial spotlight tint (defaults to amber --color-accent mix). */
  spotlightColor?: string | undefined;
}

/**
 * SpotlightCard — pointer-tracked radial glow driven purely by DOM CSS vars
 * (`--mx`, `--my`) with zero React re-renders. Disabled under reduced motion.
 */
export const SpotlightCard = forwardRef<HTMLDivElement, SpotlightCardProps>(
  function SpotlightCard(
    { className, style, spotlightColor, onMouseMove, children, ...props },
    ref
  ) {
    const prefersReducedMotion = useReducedMotion();

    const handleMouseMove = useCallback(
      (e: MouseEvent<HTMLDivElement>) => {
        if (
          !prefersReducedMotion &&
          !(
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
          )
        ) {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
          e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
        }
        onMouseMove?.(e);
      },
      [prefersReducedMotion, onMouseMove]
    );

    const mergedStyle: CSSProperties = spotlightColor
      ? ({ ...style, '--spotlight-color': spotlightColor } as CSSProperties)
      : { ...style };

    return (
      <div
        ref={ref}
        onMouseMove={handleMouseMove}
        className={cn('group/spotlight relative isolate', className)}
        style={mergedStyle}
        {...props}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/spotlight:opacity-100 motion-reduce:hidden"
          style={{
            background:
              'radial-gradient(28rem circle at var(--mx, 50%) var(--my, 50%), var(--spotlight-color, color-mix(in srgb, var(--color-accent) 14%, transparent)), transparent 65%)',
          }}
        />
        {children}
      </div>
    );
  }
);

export interface RevealSectionProps extends HTMLMotionProps<'div'> {
  delay?: number | undefined;
}

/**
 * RevealSection — GPU-friendly entrance animation with safe `amount: 'some'`
 * visibility threshold so tall sections never stall at low opacity.
 */
export function RevealSection({
  delay = 0,
  transition,
  children,
  ...props
}: RevealSectionProps) {
  return (
    <motion.div
      initial={{ opacity: 0.01, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={
        transition ?? {
          duration: 0.5,
          delay,
          ease: [0.16, 1, 0.3, 1],
        }
      }
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * ScrollProgressBar — 2px fixed amber hairline tracking document scroll via
 * `useScroll` + `useSpring`.
 */
export function ScrollProgressBar({ className }: { className?: string | undefined }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 36,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        'fixed top-0 left-0 right-0 z-50 h-[2px] origin-left pointer-events-none motion-reduce:hidden',
        className
      )}
      style={{
        scaleX,
        background: 'var(--color-accent)',
      }}
    />
  );
}

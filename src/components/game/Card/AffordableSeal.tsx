import { cn } from '../../../utils/cn';

interface AffordableSealProps {
  className?: string;
  /** Smaller seal for mobile-scaled cards. */
  size?: 'sm' | 'md';
}

/**
 * Gold wax-seal mark for affordable cards — soft gilt, no neon glow.
 */
export function AffordableSeal({ className, size = 'md' }: AffordableSealProps) {
  return (
    <span
      className={cn(
        'pointer-events-none absolute z-20 grid place-items-center rounded-full',
        'font-sans font-bold text-ink',
        'bg-[radial-gradient(circle_at_35%_30%,#f6e09a_0%,#e0b955_45%,#b8892e_100%)]',
        'shadow-[0_0_0_1.5px_#5a4012,0_1px_3px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.5)]',
        size === 'md'
          ? 'right-2 top-11 h-6 w-6 text-[13px] leading-none'
          : 'right-1 top-7 h-[16px] w-[16px] text-[9px] leading-none',
        className
      )}
      aria-hidden
    >
      ✓
    </span>
  );
}

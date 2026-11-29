import { cn } from '../../../utils/cn';

interface AffordableSealProps {
  className?: string;
  /** Smaller seal for mobile-scaled cards. */
  size?: 'sm' | 'md';
}

/**
 * Gold wax-seal mark for affordable cards — replaces the old neon/green tick.
 * Soft gilt, no neon glow.
 */
export function AffordableSeal({ className, size = 'md' }: AffordableSealProps) {
  return (
    <span
      className={cn(
        'pointer-events-none absolute z-20 grid place-items-center rounded-full',
        'font-sans font-black text-ink',
        'bg-[radial-gradient(circle_at_35%_30%,#f6e09a_0%,#e0b955_45%,#b8892e_100%)]',
        'shadow-[0_0_0_1.5px_#5a4012,0_0_0_3px_rgba(246,224,154,0.45),0_2px_5px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.55)]',
        size === 'md'
          ? 'right-2 top-9 h-7 w-7 text-[15px] leading-none'
          : 'right-1.5 top-7 h-[18px] w-[18px] text-[11px] leading-none',
        className
      )}
      aria-hidden
    >
      ✓
    </span>
  );
}

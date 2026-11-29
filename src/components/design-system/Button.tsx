import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-lg text-sm font-medium transition-[background-color,box-shadow,transform] duration-base ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gilt-bright/80 focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] touch-manipulation',
  {
    variants: {
      variant: {
        theme:
          'bg-gradient-to-b from-gilt-bright to-gilt text-ink shadow-md shadow-black/40 hover:brightness-110 active:brightness-95 font-display tracking-wide',
        themeOutline:
          'border border-gilt/60 bg-transparent text-parch hover:bg-gilt/15 active:bg-gilt/25',
        themeGhost: 'text-parch hover:bg-gilt/15 active:bg-gilt/25',
        accent:
          'bg-gradient-to-b from-success to-success/80 text-fg shadow-md shadow-black/40 hover:brightness-110 active:brightness-95',
        accentOutline:
          'border border-success/60 bg-transparent text-fg hover:bg-success/15 active:bg-success/25',
        accentGhost: 'text-fg hover:bg-success/15 active:bg-success/25',
        default:
          'bg-gradient-to-b from-surface-2 to-raised text-fg shadow-md shadow-black/40 border border-line/10 hover:border-line-strong/35 active:brightness-95',
        secondary:
          'border border-line/10 bg-fg/[0.06] text-fg hover:bg-fg/[0.12] active:bg-fg/[0.16]',
        outline:
          'border border-line/10 bg-transparent text-fg hover:bg-fg/[0.08] active:bg-fg/[0.12]',
        ghost: 'text-fg-muted hover:bg-fg/[0.08] hover:text-fg active:bg-fg/[0.12]',
        destructive:
          'bg-gradient-to-b from-danger to-danger/80 text-fg shadow-md shadow-black/40 hover:brightness-110 active:brightness-95',
      },
      size: {
        default: 'h-10 sm:h-10 px-4 py-2 min-h-[44px] sm:min-h-[40px]',
        sm: 'h-11 px-3 text-xs min-h-[44px] sm:h-9 sm:min-h-[36px]',
        lg: 'h-12 px-6 text-base min-h-[48px]',
        icon: 'h-10 w-10 min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';

export { Button, buttonVariants };

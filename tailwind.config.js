/** Channel helper — enables Tailwind opacity modifiers on CSS vars. */
const withAlpha = (cssVar) => `rgb(var(${cssVar}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        table: {
          DEFAULT: withAlpha('--table-rgb'),
          raised: withAlpha('--table-raised-rgb'),
        },
        bg: {
          DEFAULT: withAlpha('--bg-rgb'),
          deep: withAlpha('--bg-deep-rgb'),
        },
        raised: withAlpha('--raised-rgb'),
        surface: {
          DEFAULT: withAlpha('--surface-rgb'),
          2: withAlpha('--surface-2-rgb'),
        },
        velvet: {
          DEFAULT: withAlpha('--velvet-rgb'),
          deep: withAlpha('--velvet-deep-rgb'),
        },
        parchment: {
          DEFAULT: withAlpha('--parchment-rgb'),
          ink: withAlpha('--parchment-ink-rgb'),
        },
        parch: {
          DEFAULT: withAlpha('--parch-rgb'),
          2: withAlpha('--parch-2-rgb'),
        },
        ink: {
          DEFAULT: withAlpha('--ink-rgb'),
          muted: withAlpha('--ink-muted-rgb'),
        },
        fg: {
          DEFAULT: withAlpha('--text-rgb'),
          muted: withAlpha('--text-muted-rgb'),
        },
        gilt: {
          DEFAULT: withAlpha('--gilt-rgb'),
          bright: withAlpha('--gilt-bright-rgb'),
          dim: withAlpha('--gilt-dim-rgb'),
        },
        accent: withAlpha('--accent-rgb'),
        danger: withAlpha('--danger-rgb'),
        success: withAlpha('--success-rgb'),
        warning: withAlpha('--warning-rgb'),
        hint: withAlpha('--hint-rgb'),
        line: {
          // Default line is parchment at ~10% — use /10 explicitly in classes
          DEFAULT: withAlpha('--border-rgb'),
          strong: withAlpha('--border-strong-rgb'),
        },
        scrim: withAlpha('--scrim-rgb'),
        overlay: withAlpha('--overlay-rgb'),
        bronze: {
          DEFAULT: withAlpha('--bronze-rgb'),
          deep: withAlpha('--bronze-deep-rgb'),
        },
        silver: {
          DEFAULT: withAlpha('--silver-rgb'),
          deep: withAlpha('--silver-deep-rgb'),
        },
        goldm: {
          DEFAULT: withAlpha('--goldm-rgb'),
          deep: withAlpha('--goldm-deep-rgb'),
        },
        gem: {
          ruby: withAlpha('--gem-ruby-rgb'),
          sapphire: withAlpha('--gem-sapphire-rgb'),
          emerald: withAlpha('--gem-emerald-rgb'),
          diamond: withAlpha('--gem-diamond-rgb'),
          onyx: withAlpha('--gem-onyx-rgb'),
          gold: withAlpha('--gem-gold-rgb'),
        },
        player: {
          red: withAlpha('--player-red-rgb'),
          blue: withAlpha('--player-blue-rgb'),
          green: withAlpha('--player-green-rgb'),
          yellow: withAlpha('--player-yellow-rgb'),
        },
      },
      fontFamily: {
        sans: ['var(--font-ui)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
        label: ['var(--font-label)', 'Georgia', 'serif'],
        brand: ['var(--font-brand)', 'Georgia', 'serif'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        affordable: 'var(--shadow-affordable)',
      },
      transitionDuration: {
        fast: 'var(--dur-fast)',
        base: 'var(--dur-base)',
        slow: 'var(--dur-slow)',
      },
      transitionTimingFunction: {
        out: 'var(--ease-out)',
        spring: 'var(--ease-spring)',
      },
      animation: {
        'card-flip': 'flip 0.6s ease-in-out',
      },
      keyframes: {
        flip: {
          '0%': { transform: 'rotateY(0deg)' },
          '100%': { transform: 'rotateY(180deg)' },
        },
      },
    },
  },
  plugins: [],
}

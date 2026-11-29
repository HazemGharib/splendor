/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: 'var(--bg)',
          deep: 'var(--bg-deep)',
        },
        raised: 'var(--raised)',
        surface: {
          DEFAULT: 'var(--surface)',
          2: 'var(--surface-2)',
        },
        velvet: {
          DEFAULT: 'var(--velvet)',
          deep: 'var(--velvet-deep)',
        },
        parch: {
          DEFAULT: 'var(--parch)',
          2: 'var(--parch-2)',
        },
        ink: {
          DEFAULT: 'var(--ink)',
          muted: 'var(--ink-muted)',
        },
        fg: {
          DEFAULT: 'var(--text)',
          muted: 'var(--text-muted)',
        },
        gilt: {
          DEFAULT: 'var(--gilt)',
          bright: 'var(--gilt-bright)',
          dim: 'var(--gilt-dim)',
        },
        accent: 'var(--accent)',
        danger: 'var(--danger)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        hint: 'var(--hint)',
        line: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)',
        },
        bronze: {
          DEFAULT: 'var(--bronze)',
          deep: 'var(--bronze-deep)',
        },
        silver: {
          DEFAULT: 'var(--silver)',
          deep: 'var(--silver-deep)',
        },
        goldm: {
          DEFAULT: 'var(--goldm)',
          deep: 'var(--goldm-deep)',
        },
        gem: {
          ruby: 'var(--gem-ruby)',
          sapphire: 'var(--gem-sapphire)',
          emerald: 'var(--gem-emerald)',
          diamond: 'var(--gem-diamond)',
          onyx: 'var(--gem-onyx)',
          gold: 'var(--gem-gold)',
        },
        player: {
          red: 'var(--player-red)',
          blue: 'var(--player-blue)',
          green: 'var(--player-green)',
          yellow: 'var(--player-yellow)',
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

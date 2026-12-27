/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--bg-canvas) / <alpha-value>)',
        rail: 'rgb(var(--bg-rail) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--bg-surface) / <alpha-value>)',
          hover: 'rgb(var(--bg-surface-hover) / <alpha-value>)',
          elevated: 'rgb(var(--bg-elevated) / <alpha-value>)',
          well: 'rgb(var(--bg-well) / <alpha-value>)'
        },
        line: {
          subtle: 'var(--border-subtle)',
          DEFAULT: 'var(--border-default)',
          strong: 'var(--border-strong)'
        },
        ink: {
          primary: 'rgb(var(--ink-primary) / <alpha-value>)',
          secondary: 'rgb(var(--ink-secondary) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted) / <alpha-value>)'
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          fill: 'rgb(var(--accent-fill) / <alpha-value>)',
          hover: 'rgb(var(--accent-hover) / <alpha-value>)',
          soft: 'var(--accent-soft)',
          ink: 'rgb(var(--accent-ink) / <alpha-value>)'
        },
        live: {
          DEFAULT: 'rgb(var(--live) / <alpha-value>)',
          soft: 'var(--live-soft)'
        },
        danger: {
          DEFAULT: 'rgb(var(--danger) / <alpha-value>)',
          soft: 'var(--danger-soft)'
        },
        warn: {
          DEFAULT: 'rgb(var(--warn) / <alpha-value>)',
          soft: 'var(--warn-soft)'
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          'Cantarell',
          'Ubuntu',
          'Noto Sans',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'sans-serif'
        ],
        mono: [
          'JetBrains Mono',
          'Fira Code',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace'
        ]
      },
      keyframes: {
        'panel-in': {
          '0%': { opacity: '0', transform: 'translateX(16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' }
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(4px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' }
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        'eq-bar': {
          '0%, 100%': { transform: 'scaleY(0.28)' },
          '50%': { transform: 'scaleY(1)' }
        }
      },
      animation: {
        'panel-in': 'panel-in 180ms cubic-bezier(0.23, 1, 0.32, 1)',
        'pop-in': 'pop-in 150ms cubic-bezier(0.23, 1, 0.32, 1)',
        'fade-in': 'fade-in 140ms ease-out',
        'eq-1': 'eq-bar 620ms ease-in-out infinite',
        'eq-2': 'eq-bar 480ms ease-in-out 120ms infinite',
        'eq-3': 'eq-bar 700ms ease-in-out 220ms infinite'
      }
    }
  },
  plugins: []
}

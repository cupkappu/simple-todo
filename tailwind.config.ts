import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,js,jsx,mdx}'],
  theme: {
    extend: {
      colors: {
        pixel: {
          bg: '#f4f1ff',
          grid: '#e3def8',
          ink: '#1a1736',
          blue: '#5b7cff',
          'blue-deep': '#3a4ec9',
          pink: '#ff7ad9',
          green: '#7be4a8',
          yellow: '#ffd86b',
          red: '#ff6b6b',
          purple: '#a78bff',
          mute: '#9b95c4',
        },
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        pixel: '4px 4px 0 0 #1a1736',
        'pixel-sm': '2px 2px 0 0 #1a1736',
        'pixel-lg': '6px 6px 0 0 #1a1736',
      },
      keyframes: {
        // pixel-style step animations (no smooth easing)
        'pixel-pop': {
          '0%':   { transform: 'scale(0)' },
          '70%':  { transform: 'scale(1.15)' },
          '100%': { transform: 'scale(1)' },
        },
        'pixel-drop-in': {
          '0%':   { transform: 'translateY(-8px)', opacity: '0' },
          '50%':  { transform: 'translateY(2px)',  opacity: '1' },
          '75%':  { transform: 'translateY(-1px)', opacity: '1' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        'pixel-slide-out-right': {
          '0%':   { transform: 'translateX(0)',    opacity: '1' },
          '100%': { transform: 'translateX(20px)', opacity: '0' },
        },
        'pixel-fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'pixel-fade-out': {
          '0%':   { opacity: '1' },
          '100%': { opacity: '0' },
        },
        'pixel-flash-yellow': {
          '0%':   { backgroundColor: 'rgba(255,216,107,1)' },
          '50%':  { backgroundColor: 'rgba(255,216,107,0.4)' },
          '100%': { backgroundColor: 'rgba(255,216,107,1)' },
        },
        'pixel-blink': {
          '0%, 60%':   { opacity: '1' },
          '70%, 100%': { opacity: '0.55' },
        },
        'pixel-pulse-outline': {
          '0%, 100%': { outlineColor: 'rgba(91,124,255,1)' },
          '50%':      { outlineColor: 'rgba(91,124,255,0.4)' },
        },
        'pixel-progress-fill': {
          '0%':   { width: '0%' },
          '100%': { width: 'var(--target-width, 0%)' },
        },
        'pixel-press': {
          '0%':   { transform: 'scale(1)' },
          '50%':  { transform: 'scale(0.92)' },
          '100%': { transform: 'scale(1)' },
        },
        'pixel-check': {
          '0%':   { transform: 'scale(0) rotate(0deg)',   opacity: '0' },
          '50%':  { transform: 'scale(1.3) rotate(8deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(0deg)',   opacity: '1' },
        },
      },
      animation: {
        'pixel-pop':          'pixel-pop 220ms steps(3, end)',
        'pixel-drop-in':      'pixel-drop-in 240ms steps(4, end)',
        'pixel-slide-out':    'pixel-slide-out-right 200ms steps(4, end) forwards',
        'pixel-fade-in':      'pixel-fade-in 160ms steps(2, end)',
        'pixel-fade-out':     'pixel-fade-out 160ms steps(2, end) forwards',
        'pixel-flash':        'pixel-flash-yellow 280ms steps(3, end)',
        'pixel-blink':        'pixel-blink 1.4s steps(2, end) infinite',
        'pixel-pulse-out':    'pixel-pulse-outline 600ms steps(3, end) infinite',
        'pixel-progress':     'pixel-progress-fill 600ms steps(8, end)',
        'pixel-press':        'pixel-press 120ms steps(2, end)',
        'pixel-check':        'pixel-check 240ms steps(3, end)',
      },
    },
  },
  plugins: [],
};
export default config;

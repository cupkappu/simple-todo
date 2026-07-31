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
        'pixel-drop-bounce': {
          '0%':   { transform: 'translateY(-14px)', opacity: '0' },
          '40%':  { transform: 'translateY(4px)',  opacity: '1' },
          '60%':  { transform: 'translateY(-3px)', opacity: '1' },
          '80%':  { transform: 'translateY(1px)',  opacity: '1' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        'pixel-new-flash': {
          '0%, 100%': { boxShadow: '4px 4px 0 0 #1a1736' },
          '20%':      { boxShadow: '4px 4px 0 0 #5b7cff, 0 0 0 4px #ffd86b' },
          '40%':      { boxShadow: '4px 4px 0 0 #1a1736' },
          '60%':      { boxShadow: '4px 4px 0 0 #5b7cff, 0 0 0 4px #ffd86b' },
          '80%':      { boxShadow: '4px 4px 0 0 #1a1736' },
        },
        'pixel-complete': {
          '0%':   { transform: 'translateX(0) scale(1)',         backgroundColor: 'rgba(123,228,168,0)' },
          '20%':  { transform: 'translateX(-10px) scale(1.01)',  backgroundColor: 'rgba(123,228,168,0.6)' },
          '40%':  { transform: 'translateX(6px) scale(1)',       backgroundColor: 'rgba(123,228,168,0.4)' },
          '60%':  { transform: 'translateX(-3px) scale(1)',      backgroundColor: 'rgba(123,228,168,0.2)' },
          '100%': { transform: 'translateX(0) scale(1)',         backgroundColor: 'rgba(123,228,168,0)' },
        },
        'pixel-line-through': {
          '0%':   { backgroundSize: '0% 3px' },
          '100%': { backgroundSize: '100% 3px' },
        },
        'pixel-submit-bounce': {
          '0%':   { transform: 'scale(1)' },
          '40%':  { transform: 'scale(0.82)' },
          '70%':  { transform: 'scale(1.08)' },
          '100%': { transform: 'scale(1)' },
        },
        'pixel-input-flash': {
          '0%, 100%': { boxShadow: '4px 4px 0 0 #1a1736' },
          '50%':      { boxShadow: '4px 4px 0 0 #ffd86b' },
        },
        'pixel-stripe-grow': {
          '0%':   { transform: 'scaleY(0)' },
          '60%':  { transform: 'scaleY(1.15)' },
          '100%': { transform: 'scaleY(1)' },
        },
        'pixel-add-rotate': {
          '0%':   { transform: 'rotate(0deg) scale(1)' },
          '50%':  { transform: 'rotate(90deg) scale(0.7)' },
          '100%': { transform: 'rotate(0deg) scale(1)' },
        },
        'pixel-check-stroke': {
          '0%':   { strokeDashoffset: '24' },
          '100%': { strokeDashoffset: '0' },
        },
        'pixel-yellow-flash': {
          '0%':   { backgroundColor: 'rgba(255,216,107,1)' },
          '50%':  { backgroundColor: 'rgba(255,216,107,0.5)' },
          '100%': { backgroundColor: 'rgba(255,216,107,0)' },
        },
        'pixel-shake': {
          '0%':   { transform: 'translateY(0)' },
          '25%':  { transform: 'translateY(-3px)' },
          '50%':  { transform: 'translateY(3px)' },
          '75%':  { transform: 'translateY(-1px)' },
          '100%': { transform: 'translateY(0)' },
        },
        'pixel-row-hover': {
          '0%':   { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(2px)' },
        },
        'pixel-filter-pop': {
          '0%':   { transform: 'scale(0.92)' },
          '60%':  { transform: 'scale(1.04)' },
          '100%': { transform: 'scale(1)' },
        },
        'pixel-progress-grow': {
          '0%':   { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        'pixel-particle-tl': {
          '0%':   { transform: 'translate(0, 0) scale(1)',     opacity: '1' },
          '100%': { transform: 'translate(-64px, -64px) scale(0)', opacity: '0' },
        },
        'pixel-particle-tr': {
          '0%':   { transform: 'translate(0, 0) scale(1)',     opacity: '1' },
          '100%': { transform: 'translate(64px, -64px) scale(0)', opacity: '0' },
        },
        'pixel-particle-bl': {
          '0%':   { transform: 'translate(0, 0) scale(1)',     opacity: '1' },
          '100%': { transform: 'translate(-64px, 64px) scale(0)', opacity: '0' },
        },
        'pixel-particle-br': {
          '0%':   { transform: 'translate(0, 0) scale(1)',     opacity: '1' },
          '100%': { transform: 'translate(64px, 64px) scale(0)', opacity: '0' },
        },
        'pixel-row-pop': {
          '0%':   { transform: 'scale(1)' },
          '40%':  { transform: 'scale(1.025)' },
          '100%': { transform: 'scale(1)' },
        },
        'pixel-checkbox-pop': {
          '0%':   { transform: 'scale(1)' },
          '25%':  { transform: 'scale(0.82)' },
          '60%':  { transform: 'scale(1.10)' },
          '100%': { transform: 'scale(1)' },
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
        'pixel-press':        'pixel-press 120ms steps(2, end)',
        'pixel-check':        'pixel-check 240ms steps(3, end)',
        'pixel-drop-bounce':  'pixel-drop-bounce 380ms steps(5, end)',
        'pixel-new-flash':    'pixel-new-flash 1.2s steps(5, end) 2',
        'pixel-complete':     'pixel-complete 360ms steps(4, end)',
        'pixel-line-through': 'pixel-line-through 280ms steps(4, end) forwards',
        'pixel-submit':       'pixel-submit-bounce 220ms steps(3, end)',
        'pixel-input-flash':  'pixel-input-flash 320ms steps(2, end)',
        'pixel-stripe-grow':  'pixel-stripe-grow 320ms steps(4, end) 1',
        'pixel-add-rotate':   'pixel-add-rotate 320ms steps(3, end)',
        'pixel-check-stroke': 'pixel-check-stroke 200ms steps(4, end) forwards',
        'pixel-yellow-flash': 'pixel-yellow-flash 200ms steps(2, end)',
        'pixel-shake':        'pixel-shake 200ms steps(4, end)',
        'pixel-progress-grow':'pixel-progress-grow 600ms steps(10, end)',
        'pixel-particle-tl':  'pixel-particle-tl 900ms steps(10, end) forwards',
        'pixel-particle-tl-delay': 'pixel-particle-tl 900ms steps(10, end) 60ms forwards',
        'pixel-particle-tr':  'pixel-particle-tr 900ms steps(10, end) forwards',
        'pixel-particle-bl':  'pixel-particle-bl 900ms steps(10, end) forwards',
        'pixel-particle-br':  'pixel-particle-br 900ms steps(10, end) forwards',
        'pixel-row-pop':      'pixel-row-pop 240ms steps(3, end)',
        'pixel-checkbox-pop': 'pixel-checkbox-pop 200ms steps(3, end)',
        'pixel-filter-pop':   'pixel-filter-pop 220ms steps(3, end)',
      },
    },
  },
  plugins: [],
};
export default config;

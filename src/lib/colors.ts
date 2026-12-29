import type { ColorKey } from '../types'

export const PILLAR_COLORS: ColorKey[] = ['pink', 'yellow', 'blue', 'lavender', 'peach', 'green', 'rose', 'teal']

/** Literal class strings so Tailwind can detect them. */
export const COLOR_CLASSES: Record<ColorKey, { fill: string; border: string; bar: string; swatch: string }> = {
  pink: { fill: 'bg-k-pink', border: 'border-k-pink-edge', bar: 'bg-k-pink-edge', swatch: '#fbd3e0' },
  yellow: { fill: 'bg-k-yellow', border: 'border-k-yellow-edge', bar: 'bg-k-yellow-edge', swatch: '#f8eeb4' },
  blue: { fill: 'bg-k-blue', border: 'border-k-blue-edge', bar: 'bg-k-blue-edge', swatch: '#cfe0f6' },
  lavender: { fill: 'bg-k-lavender', border: 'border-k-lavender-edge', bar: 'bg-k-lavender-edge', swatch: '#ddd3f3' },
  peach: { fill: 'bg-k-peach', border: 'border-k-peach-edge', bar: 'bg-k-peach-edge', swatch: '#fdd5b5' },
  green: { fill: 'bg-k-green', border: 'border-k-green-edge', bar: 'bg-k-green-edge', swatch: '#d3e7c8' },
  rose: { fill: 'bg-k-rose', border: 'border-k-rose-edge', bar: 'bg-k-rose-edge', swatch: '#f5c6c3' },
  teal: { fill: 'bg-k-teal', border: 'border-k-teal-edge', bar: 'bg-k-teal-edge', swatch: '#bfe5e0' },
}

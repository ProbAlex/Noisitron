import type { ColorPalette } from '@shared/types'

export interface PaletteOption {
  id: ColorPalette
  name: string
  swatch: string
  hint: string
}

export const COLOR_PALETTES: PaletteOption[] = [
  {
    id: 'purple',
    name: 'Purple',
    swatch: '#8B5CF6',
    hint: 'Deep violet studio'
  },
  {
    id: 'magic-blue',
    name: 'Magic Blue',
    swatch: '#3B82F6',
    hint: 'Luminous sapphire blue'
  },
  {
    id: 'fire-red',
    name: 'Fire Red',
    swatch: '#EF4444',
    hint: 'Bold crimson ember'
  },
  {
    id: 'yellow-earth',
    name: 'Yellow Earth',
    swatch: '#E0A826',
    hint: 'Warm golden ochre'
  },
  {
    id: 'leaf-mint',
    name: 'Leaf Mint Green',
    swatch: '#2DD4A0',
    hint: 'Fresh botanical mint'
  },
  {
    id: 'orange',
    name: 'Studio Orange',
    swatch: '#F26B29',
    hint: 'Warm graphite orange'
  }
]

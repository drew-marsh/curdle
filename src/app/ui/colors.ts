import { Color } from '../../shared/rules'

export type KeyColor = Color | 'unused'
export type CardColor = KeyColor | 'blank' | 'invalid'

export const cardColors = {
  green: { bg: 'bg-green-700', text: 'text-white' },
  grey: { bg: 'bg-neutral-500', text: 'text-white' },
  yellow: { bg: 'bg-[#daa520]', text: 'text-white' },
  blank: { bg: 'bg-white', text: 'text-black' },
  unused: { bg: 'bg-neutral-300', text: 'text-black' },
  invalid: { bg: 'bg-white', text: 'text-red-600' },
} satisfies Record<CardColor, { bg: string; text: string }>

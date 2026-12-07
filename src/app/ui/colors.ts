import { Color } from '../../shared/rules'

export type KeyColor = Color | 'unused'
export type CardColor = KeyColor | 'blank' | 'invalid'

export const cardColors = {
  green: { bg: 'bg-green-700', text: 'text-white' },
  grey: { bg: 'bg-neutral-500 dark:bg-neutral-700', text: 'text-white' },
  yellow: { bg: 'bg-[#daa520]', text: 'text-white' },
  blank: {
    bg: 'bg-white dark:bg-neutral-900',
    text: 'text-black dark:text-white',
  },
  unused: {
    bg: 'bg-neutral-300 dark:bg-neutral-500',
    text: 'text-black dark:text-white',
  },
  invalid: {
    bg: 'bg-white dark:bg-neutral-900',
    text: 'text-red-600 dark:text-red-400',
  },
} satisfies Record<CardColor, { bg: string; text: string }>

import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Badge } from './Badge.vue'

export const badgeVariants = cva(
  'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-sm px-2 text-xs font-medium tracking-[0.01em]',
  {
    variants: {
      variant: {
        default: 'bg-sunken text-stone-700',
        claret: 'bg-claret-100 text-claret-700',
        outline: 'bg-transparent text-text-2 shadow-[inset_0_0_0_1px_hsl(var(--border-strong))]',
        // Legacy variants: still read by pages pending their own pass.
        secondary: 'bg-neutral-100 text-neutral-800',
        destructive: 'border border-destructive text-destructive',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export type BadgeVariants = VariantProps<typeof badgeVariants>

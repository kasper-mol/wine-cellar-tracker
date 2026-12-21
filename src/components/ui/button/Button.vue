<script setup lang="ts">
import { cn } from '@/lib/utils'

defineOptions({
  name: 'UiButton',
})

withDefaults(
  defineProps<{
    variant?:
      | 'default'
      | 'secondary'
      | 'outline'
      | 'ghost'
      | 'destructive'
      | 'destructive-solid'
      | 'link'
    size?: 'default' | 'sm' | 'lg' | 'icon'
  }>(),
  {
    variant: 'default',
    size: 'default',
  },
)
</script>

<template>
  <button
    v-bind="$attrs"
    :class="
      cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-sans text-sm font-semibold tracking-[0.005em] transition-colors disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45',
        {
          default: 'bg-primary text-primary-foreground hover:bg-claret-700',
          secondary: 'border border-border bg-card text-foreground hover:border-border-strong',
          outline: 'border border-border bg-card text-foreground hover:border-border-strong',
          ghost: 'text-text-2 hover:bg-stone-100 hover:text-foreground',
          destructive: 'text-destructive hover:bg-destructive/[0.08]',
          'destructive-solid': 'bg-destructive text-primary-foreground hover:bg-destructive/90',
          link: 'text-primary underline-offset-[3px] hover:underline',
        }[variant],
        {
          default: 'h-[38px] px-4',
          sm: 'h-8 px-3 text-[13px]',
          lg: 'h-11 px-6',
          icon: 'h-[34px] w-[34px] p-0 text-stone-500 hover:bg-stone-100 hover:text-foreground',
        }[size],
        (variant === 'ghost' || variant === 'destructive') && size === 'default' ? 'px-3' : '',
        $attrs.class as string,
      )
    "
  >
    <slot />
  </button>
</template>

<template>
  <div :class="cardClasses">
    <div class="flex items-center gap-3">
      <!-- Icon container -->
      <div 
        class="flex-shrink-0 rounded-full flex items-center justify-center"
        :class="[iconContainerSize, iconBgClass]"
      >
        <component
          :is="icon"
          :class="[iconSize, iconColorClass]"
          aria-hidden="true"
        />
      </div>
      
      <!-- Content -->
      <div class="flex-1 min-w-0">
        <dd class="flex items-baseline gap-1">
          <span :class="valueClasses">{{ formattedValue }}</span>
          <span v-if="suffix" class="text-sm text-gray-500">{{ suffix }}</span>
        </dd>
        <dt class="text-sm font-medium text-gray-500 truncate">{{ title }}</dt>
      </div>
      
      <!-- Optional badge slot -->
      <div v-if="$slots.badge" class="flex-shrink-0">
        <slot name="badge" />
      </div>
    </div>
    
    <!-- Optional description/progress slot -->
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue';

// Props
const props = withDefaults(defineProps<{
  /** Stat title/label */
  title: string;
  /** Raw value */
  value: number | string;
  /** Optional suffix (e.g., "days", "points") */
  suffix?: string;
  /** Icon component */
  icon: Component;
  /** Icon theme color */
  theme?: 'primary' | 'success' | 'warning' | 'fire' | 'gold' | 'neutral';
  /** Card size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Card background variant */
  variant?: 'default' | 'bordered' | 'gradient';
  /** Whether icon is active (affects styling) */
  active?: boolean;
}>(), {
  theme: 'primary',
  size: 'md',
  variant: 'default',
  active: true,
});

// Format large numbers
const formattedValue = computed(() => {
  if (typeof props.value === 'string') return props.value;
  if (props.value >= 1000) {
    return `${(props.value / 1000).toFixed(1)}k`;
  }
  return props.value.toString();
});

// Card classes
const cardClasses = computed(() => {
  const base = 'rounded-xl';
  const sizes = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-5',
  };
  const variants = {
    default: 'bg-white shadow-sm border border-gray-100',
    bordered: 'bg-white border border-gray-200',
    gradient: 'bg-gradient-to-br from-white to-gray-50 shadow-sm border border-gray-100',
  };
  return `${base} ${sizes[props.size]} ${variants[props.variant]}`;
});

// Icon container size
const iconContainerSize = computed(() => {
  const sizes = {
    sm: 'w-10 h-10',
    md: 'w-12 h-12',
    lg: 'w-14 h-14',
  };
  return sizes[props.size];
});

// Icon size
const iconSize = computed(() => {
  const sizes = {
    sm: 'h-5 w-5',
    md: 'h-6 w-6',
    lg: 'h-7 w-7',
  };
  return sizes[props.size];
});

// Icon background color based on theme
const iconBgClass = computed(() => {
  if (!props.active) return 'bg-gray-100';
  
  const themes = {
    primary: 'bg-jello-100',
    success: 'bg-sales-success/10',
    warning: 'bg-sales-warning/10',
    fire: 'bg-sales-fire/10',
    gold: 'bg-sales-gold/10',
    neutral: 'bg-gray-100',
  };
  return themes[props.theme];
});

// Icon color based on theme
const iconColorClass = computed(() => {
  if (!props.active) return 'text-gray-400';
  
  const themes = {
    primary: 'text-jello-600',
    success: 'text-sales-success',
    warning: 'text-sales-warning',
    fire: 'text-sales-fire',
    gold: 'text-sales-gold',
    neutral: 'text-gray-500',
  };
  return themes[props.theme];
});

// Value text classes
const valueClasses = computed(() => {
  const sizes = {
    sm: 'text-2xl font-bold text-gray-900',
    md: 'text-3xl font-bold text-gray-900',
    lg: 'text-4xl font-bold text-gray-900',
  };
  return sizes[props.size];
});
</script>


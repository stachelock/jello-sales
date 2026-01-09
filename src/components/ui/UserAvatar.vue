<template>
  <div 
    class="relative inline-flex items-center justify-center overflow-hidden"
    :class="[sizeClass, roundedClass, !hasImage ? bgClass : '']"
  >
    <!-- Image -->
    <img
      v-if="hasImage && !imageError"
      :src="imageUrl"
      :alt="altText"
      class="h-full w-full object-cover"
      :class="roundedClass"
      @error="handleImageError"
      @load="handleImageLoad"
    />
    
    <!-- Loading skeleton while image loads -->
    <div 
      v-if="hasImage && !imageLoaded && !imageError"
      class="absolute inset-0 animate-pulse"
      :class="[roundedClass, 'bg-gray-200']"
    />
    
    <!-- Initials fallback -->
    <span
      v-if="!hasImage || imageError"
      class="font-medium"
      :class="[textSizeClass, textColorClass]"
    >
      {{ initials }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

interface Props {
  /** URL of the image to display */
  imageUrl?: string | null;
  /** Name to derive initials from */
  name?: string;
  /** Alt text for the image */
  alt?: string;
  /** Size of the avatar (Tailwind size value: 8, 10, 12, 16, 20, 24) */
  size?: number | string;
  /** Background color class when showing initials */
  bgColor?: string;
  /** Text color class for initials */
  textColor?: string;
  /** Shape: 'circle' or 'rounded' */
  shape?: 'circle' | 'rounded';
}

const props = withDefaults(defineProps<Props>(), {
  imageUrl: null,
  name: '',
  alt: '',
  size: 12,
  bgColor: 'bg-jello-100',
  textColor: 'text-jello-600',
  shape: 'circle',
});

// State
const imageError = ref(false);
const imageLoaded = ref(false);

// Computed
const hasImage = computed(() => {
  return props.imageUrl && props.imageUrl.trim().length > 0;
});

const altText = computed(() => {
  return props.alt || props.name || 'User avatar';
});

const initials = computed(() => {
  if (!props.name || props.name.trim().length === 0) {
    return '?';
  }
  
  const names = props.name.trim().split(/\s+/).filter(Boolean);
  
  if (names.length === 0) return '?';
  if (names.length === 1) {
    return names[0].charAt(0).toUpperCase();
  }
  
  // First and last initial
  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
});

// Size classes
const sizeClass = computed(() => {
  const size = Number(props.size);
  const sizeMap: Record<number, string> = {
    6: 'h-6 w-6',
    8: 'h-8 w-8',
    10: 'h-10 w-10',
    12: 'h-12 w-12',
    14: 'h-14 w-14',
    16: 'h-16 w-16',
    20: 'h-20 w-20',
    24: 'h-24 w-24',
  };
  return sizeMap[size] || `h-${size} w-${size}`;
});

const textSizeClass = computed(() => {
  const size = Number(props.size);
  if (size <= 8) return 'text-xs';
  if (size <= 12) return 'text-sm';
  if (size <= 16) return 'text-base';
  if (size <= 20) return 'text-lg';
  return 'text-xl';
});

const roundedClass = computed(() => {
  return props.shape === 'circle' ? 'rounded-full' : 'rounded-lg';
});

const bgClass = computed(() => props.bgColor);
const textColorClass = computed(() => props.textColor);

// Methods
function handleImageError() {
  imageError.value = true;
  imageLoaded.value = false;
}

function handleImageLoad() {
  imageLoaded.value = true;
  imageError.value = false;
}
</script>


<template>
  <header class="bg-white border-b border-gray-200 sticky top-0 z-40">
    <div class="max-w-lg mx-auto px-4">
      <div class="flex items-center justify-between h-14">
        <!-- Left: Back button or Logo -->
        <div class="flex items-center gap-3">
          <button 
            v-if="showBackButton" 
            @click="handleBack"
            class="p-2 -ml-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeftIcon class="h-5 w-5 text-gray-600" />
          </button>
          <img v-else :src="LogoRings" class="h-8 w-auto" alt="Shirly" />
          
          <!-- Title -->
          <div v-if="title" class="min-w-0">
            <h1 class="text-lg font-bold text-gray-900 truncate">{{ title }}</h1>
            <p v-if="subtitle" class="text-xs text-gray-500 truncate">{{ subtitle }}</p>
          </div>
        </div>
        
        <!-- Right side actions -->
        <div class="flex items-center gap-2">
          <slot name="actions" />
        </div>
      </div>
    </div>
    
    <!-- Optional sub-header for tabs, search, etc. -->
    <div v-if="$slots.subheader || $slots.tabs" class="border-t border-gray-100 bg-white">
      <div class="max-w-lg mx-auto px-4 py-3">
        <!-- Custom subheader slot -->
        <slot name="subheader" />
        
        <!-- Page-specific tabs -->
        <div v-if="$slots.tabs" class="flex gap-1 bg-gray-100 rounded-lg p-1">
          <slot name="tabs" />
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { ArrowLeftIcon } from '@heroicons/vue/24/outline';
import LogoRings from '@/assets/icons/shirly_logo_rings.svg';

interface Props {
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showBackButton: false,
});

const emit = defineEmits<{
  back: [];
}>();

const router = useRouter();

function handleBack(): void {
  emit('back');
  router.back();
}
</script>


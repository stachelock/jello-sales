<template>
  <div class="min-h-screen bg-jello-50 pb-20 overflow-x-hidden">
    <!-- Header -->
    <header class="bg-white border-b border-gray-200 sticky top-0 z-40 w-full">
      <!-- Primary header row -->
      <div class="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
        <!-- Left: Back button or Logo + Title -->
        <div class="flex items-center gap-3 min-w-0">
          <button 
            v-if="showBackButton" 
            @click="handleBack"
            class="p-2 -ml-2 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
          >
            <ArrowLeftIcon class="h-5 w-5 text-gray-600" />
          </button>
          <img v-else :src="LogoRings" class="h-8 w-auto flex-shrink-0" alt="Shirly" />
          
          <div class="min-w-0">
            <h1 class="text-lg font-bold text-gray-900 truncate">{{ title }}</h1>
            <p v-if="subtitle" class="text-xs text-gray-500 truncate -mt-0.5">{{ subtitle }}</p>
          </div>
        </div>
        
        <!-- Right: Actions slot -->
        <div class="flex items-center gap-2 flex-shrink-0">
          <slot name="header-actions" />
        </div>
      </div>
      
      <!-- Secondary row: Tabs -->
      <div v-if="$slots.tabs" class="max-w-lg mx-auto px-4 pb-3">
        <div class="flex gap-1 bg-gray-100 rounded-lg p-1">
          <slot name="tabs" />
        </div>
      </div>
      
      <!-- Tertiary row: Search/Filters -->
      <div v-if="$slots.toolbar" class="max-w-lg mx-auto px-4 pb-3">
        <slot name="toolbar" />
      </div>
    </header>

    <!-- Main content -->
    <main class="max-w-lg mx-auto px-4 py-4">
      <slot />
    </main>

    <!-- Bottom navigation -->
    <BottomNav />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { ArrowLeftIcon } from '@heroicons/vue/24/outline';
import BottomNav from '@/components/layout/BottomNav.vue';
import LogoRings from '@/assets/icons/shirly_logo_rings.svg';

interface Props {
  title: string;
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


<template>
  <div class="pack-progress-container">
    <!-- Progress bar -->
    <div class="pack-progress">
      <div 
        class="pack-progress-bar"
        :style="{ width: `${progress}%` }"
      />
    </div>
    
    <!-- Progress text -->
    <div class="flex justify-between items-center mt-2">
      <span class="text-sm font-medium text-gray-600">
        {{ completedCount }} of {{ totalCount }} completed
      </span>
      <span class="text-sm font-bold text-jello-600">
        {{ Math.round(progress) }}%
      </span>
    </div>
    
    <!-- Pack type badge with change option -->
    <div v-if="packType" class="mt-2 flex items-center gap-2">
      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-jello-100 text-jello-800">
        {{ packTypeLabel }}
      </span>
      <button
        @click="emit('change-pack')"
        class="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-gray-500 hover:text-jello-600 hover:bg-jello-50 rounded-md transition-colors"
      >
        <ArrowPathIcon class="h-3.5 w-3.5" />
        Change
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { ArrowPathIcon } from '@heroicons/vue/24/outline';
import type { PackType } from '@/types';

interface Props {
  progress: number;
  completedCount: number;
  totalCount: number;
  packType?: PackType;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'change-pack': [];
}>();

const PACK_TYPE_LABELS: Record<PackType, string> = {
  'random': 'Random Mix',
  'sec': 'SEC Schools',
  'big-ten': 'Big Ten Schools',
  'acc': 'ACC Schools',
  'pac-12': 'Pac-12 Schools',
  'big-12': 'Big 12 Schools',
  'sororities': 'Sororities',
  'fraternities': 'Fraternities',
  'civic': 'Civic Organizations',
  'not-contacted-30': 'Not Contacted (30+ days)'
};

const packTypeLabel = computed(() => {
  if (!props.packType) return '';
  return PACK_TYPE_LABELS[props.packType] || props.packType;
});
</script>


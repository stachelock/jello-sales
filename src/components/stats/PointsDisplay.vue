<template>
  <div class="points-display">
    <!-- Current points -->
    <div class="flex items-center gap-3">
      <div class="w-12 h-12 rounded-full bg-gradient-to-br from-sales-gold to-yellow-500 flex items-center justify-center shadow-md">
        <TrophyIcon class="h-6 w-6 text-white" />
      </div>
      <div>
        <div class="flex items-baseline gap-1">
          <span class="text-3xl font-bold text-gray-900">
            {{ formatPoints(totalPoints) }}
          </span>
          <span class="text-sm text-gray-500">points</span>
        </div>
        <p class="text-sm text-gray-600">
          {{ rankTitle }}
        </p>
      </div>
    </div>
    
    <!-- Progress to next rank -->
    <div v-if="nextRankProgress.percentage < 100" class="mt-4">
      <div class="flex justify-between text-xs text-gray-500 mb-1">
        <span>Progress to {{ nextRankProgress.nextTitle }}</span>
        <span>{{ nextRankProgress.percentage }}%</span>
      </div>
      <div class="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div 
          class="h-full bg-gradient-to-r from-sales-gold to-yellow-500 transition-all duration-500"
          :style="{ width: `${nextRankProgress.percentage}%` }"
        />
      </div>
      <p class="text-xs text-gray-400 mt-1">
        {{ nextRankProgress.next - nextRankProgress.current }} points to go
      </p>
    </div>
    
    <!-- Max rank achieved -->
    <div v-else class="mt-3 text-sm text-sales-gold flex items-center gap-1">
      <SparklesIcon class="h-4 w-4" />
      <span>Maximum rank achieved!</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { TrophyIcon, SparklesIcon } from '@heroicons/vue/24/solid';
import { usePoints } from '@/composables/usePoints';

const { totalPoints, formatPoints, getRankTitle, getNextRankProgress } = usePoints();

const rankTitle = computed(() => getRankTitle(totalPoints.value));
const nextRankProgress = computed(() => getNextRankProgress(totalPoints.value));
</script>


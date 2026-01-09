<template>
  <div class="streak-display">
    <div 
      class="flex items-center gap-2"
      :class="{ 'animate-fire-pulse': currentStreak > 0 && isStreakAtRisk }"
    >
      <div 
        class="w-12 h-12 rounded-full flex items-center justify-center"
        :class="streakBgClass"
      >
        <FireIcon 
          class="h-6 w-6"
          :class="streakIconClass"
        />
      </div>
      <div>
        <div class="flex items-baseline gap-1">
          <span class="text-3xl font-bold" :class="streakTextClass">
            {{ currentStreak }}
          </span>
          <span class="text-sm text-gray-500">days</span>
        </div>
        <p class="text-sm" :class="messageClass">
          {{ streakMessage }}
        </p>
      </div>
    </div>
    
    <!-- Streak bonus indicator -->
    <div v-if="streakBonus > 0" class="mt-2 text-xs text-sales-gold flex items-center gap-1">
      <SparklesIcon class="h-3 w-3" />
      <span>+{{ streakBonus }} bonus points per action</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { FireIcon, SparklesIcon } from '@heroicons/vue/24/solid';
import { useStreak } from '@/composables/useStreak';

const { 
  currentStreak, 
  isStreakAtRisk, 
  isActiveToday,
  streakMessage, 
  streakBonus 
} = useStreak();

const streakBgClass = computed(() => {
  if (currentStreak.value === 0) return 'bg-gray-100';
  if (isStreakAtRisk.value) return 'bg-sales-warning/20';
  return 'bg-sales-fire/20';
});

const streakIconClass = computed(() => {
  if (currentStreak.value === 0) return 'text-gray-400';
  if (isStreakAtRisk.value) return 'text-sales-warning';
  return 'text-sales-fire';
});

const streakTextClass = computed(() => {
  if (currentStreak.value === 0) return 'text-gray-400';
  if (isStreakAtRisk.value) return 'text-sales-warning';
  return 'text-sales-fire';
});

const messageClass = computed(() => {
  if (isStreakAtRisk.value) return 'text-sales-warning';
  if (isActiveToday.value) return 'text-sales-success';
  return 'text-gray-500';
});
</script>


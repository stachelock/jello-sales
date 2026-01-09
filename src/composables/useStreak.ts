import { computed } from 'vue';
import { useSalesUserStore } from '@/store/salesUser.store';

/**
 * Composable for streak-related functionality
 */
export function useStreak() {
  const salesUserStore = useSalesUserStore();

  const currentStreak = computed(() => salesUserStore.salesUser?.currentStreak || 0);
  const longestStreak = computed(() => salesUserStore.salesUser?.longestStreak || 0);
  const lastActiveDate = computed(() => salesUserStore.salesUser?.lastActiveDate);

  const isStreakAtRisk = computed(() => {
    if (!lastActiveDate.value) return false;
    
    const lastActive = lastActiveDate.value.toDate?.();
    if (!lastActive) return false;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const lastActiveDay = new Date(lastActive.getFullYear(), lastActive.getMonth(), lastActive.getDate());
    
    // Streak is at risk if last activity was yesterday (need to do something today)
    const daysDiff = Math.floor((today.getTime() - lastActiveDay.getTime()) / (1000 * 60 * 60 * 24));
    return daysDiff === 1;
  });

  const isActiveToday = computed(() => {
    if (!lastActiveDate.value) return false;
    
    const lastActive = lastActiveDate.value.toDate?.();
    if (!lastActive) return false;

    const today = new Date().toISOString().split('T')[0];
    const lastActiveStr = lastActive.toISOString().split('T')[0];
    
    return today === lastActiveStr;
  });

  const streakMessage = computed(() => {
    if (currentStreak.value === 0) {
      return 'Start your streak today!';
    }
    
    if (isActiveToday.value) {
      return `${currentStreak.value} day streak! Keep it going!`;
    }
    
    if (isStreakAtRisk.value) {
      return `Don't lose your ${currentStreak.value} day streak!`;
    }
    
    return `${currentStreak.value} day streak!`;
  });

  const streakBonus = computed(() => {
    return currentStreak.value * 5; // 5 points per streak day
  });

  async function updateStreak(): Promise<void> {
    await salesUserStore.updateStreak();
  }

  return {
    currentStreak,
    longestStreak,
    lastActiveDate,
    isStreakAtRisk,
    isActiveToday,
    streakMessage,
    streakBonus,
    updateStreak
  };
}


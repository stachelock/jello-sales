import { computed } from 'vue';
import { useSalesUserStore } from '@/store/salesUser.store';
import { POINTS } from '@/types';

/**
 * Composable for points-related functionality
 */
export function usePoints() {
  const salesUserStore = useSalesUserStore();

  const totalPoints = computed(() => salesUserStore.salesUser?.totalPoints || 0);
  const currentStreak = computed(() => salesUserStore.salesUser?.currentStreak || 0);

  /**
   * Calculate points with streak bonus
   */
  function calculatePointsWithBonus(basePoints: number): number {
    const streakBonus = currentStreak.value * POINTS.STREAK_BONUS_MULTIPLIER;
    return basePoints + streakBonus;
  }

  /**
   * Format points for display (e.g., 1.5k for 1500)
   */
  function formatPoints(points: number): string {
    if (points >= 1000000) {
      return `${(points / 1000000).toFixed(1)}M`;
    }
    if (points >= 1000) {
      return `${(points / 1000).toFixed(1)}k`;
    }
    return points.toString();
  }

  /**
   * Get the rank title based on total points
   */
  function getRankTitle(points: number): string {
    if (points >= 10000) return 'Sales Champion';
    if (points >= 5000) return 'Sales Expert';
    if (points >= 2500) return 'Sales Pro';
    if (points >= 1000) return 'Sales Star';
    if (points >= 500) return 'Rising Star';
    if (points >= 100) return 'Newcomer';
    return 'Starter';
  }

  /**
   * Get progress to next rank
   */
  function getNextRankProgress(points: number): { current: number; next: number; percentage: number; nextTitle: string } {
    const ranks = [
      { threshold: 0, title: 'Starter' },
      { threshold: 100, title: 'Newcomer' },
      { threshold: 500, title: 'Rising Star' },
      { threshold: 1000, title: 'Sales Star' },
      { threshold: 2500, title: 'Sales Pro' },
      { threshold: 5000, title: 'Sales Expert' },
      { threshold: 10000, title: 'Sales Champion' },
    ];

    for (let i = 0; i < ranks.length - 1; i++) {
      if (points < ranks[i + 1].threshold) {
        const current = points - ranks[i].threshold;
        const next = ranks[i + 1].threshold - ranks[i].threshold;
        const percentage = Math.round((current / next) * 100);
        return {
          current,
          next,
          percentage,
          nextTitle: ranks[i + 1].title
        };
      }
    }

    // Max rank reached
    return {
      current: points,
      next: points,
      percentage: 100,
      nextTitle: 'Sales Champion'
    };
  }

  /**
   * Add points with automatic streak bonus
   */
  async function addPoints(basePoints: number): Promise<void> {
    await salesUserStore.addPoints(basePoints);
  }

  return {
    totalPoints,
    currentStreak,
    calculatePointsWithBonus,
    formatPoints,
    getRankTitle,
    getNextRankProgress,
    addPoints,
    POINTS
  };
}


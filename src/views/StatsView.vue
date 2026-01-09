<template>
  <div class="min-h-screen bg-jello-50 pb-20">
    <!-- Header -->
    <header class="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div class="max-w-lg mx-auto px-4 py-3">
        <h1 class="text-xl font-bold text-gray-900">Stats & Leaderboard</h1>
      </div>
    </header>

    <!-- Main content -->
    <main class="max-w-lg mx-auto px-4 py-4 space-y-4">
      <!-- Loading -->
      <div v-if="isLoading" class="flex justify-center py-8">
        <UiLoading size="lg" theme="primary" />
      </div>

      <template v-else>
        <!-- Stats cards grid -->
        <div class="grid grid-cols-2 gap-3">
          <!-- Current Streak -->
          <StatCard
            title="Day Streak"
            :value="currentStreak"
            :icon="FireIcon"
            theme="fire"
            :active="currentStreak > 0"
          />

          <!-- Total Points -->
          <StatCard
            title="Points"
            :value="totalPoints"
            :icon="TrophyIcon"
            theme="gold"
          />

          <!-- Contacts Made -->
          <StatCard
            title="Contacts"
            :value="totalContacts"
            :icon="UserGroupIcon"
            theme="primary"
          />

          <!-- Emails Sent -->
          <StatCard
            title="Emails Sent"
            :value="totalEmailsSent"
            :icon="EnvelopeIcon"
            theme="success"
          />
        </div>

        <!-- Longest Streak - Featured Card -->
        <div class="relative bg-gradient-to-br from-sales-fire/5 via-sales-gold/5 to-white rounded-xl shadow-sm border border-gray-100 p-4 overflow-hidden">
          <!-- Background decoration -->
          <div class="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-sales-fire/10 to-sales-gold/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          
          <div class="relative flex items-center gap-4">
            <!-- Gradient icon container -->
            <div class="w-14 h-14 rounded-full bg-gradient-to-br from-sales-fire to-sales-gold flex items-center justify-center shadow-md">
              <SparklesIcon class="h-7 w-7 text-white" />
            </div>
            
            <!-- Content -->
            <div class="flex-1">
              <div class="flex items-baseline gap-1">
                <span class="text-3xl font-bold text-gray-900">{{ longestStreak }}</span>
                <span class="text-sm text-gray-500">days</span>
              </div>
              <p class="text-sm font-medium text-gray-600">Longest Streak</p>
            </div>
            
            <!-- Current best badge - Positioned properly -->
            <div 
              v-if="currentStreak >= longestStreak && currentStreak > 0" 
              class="absolute top-0 right-0 -mt-1 -mr-1"
            >
              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-sales-success text-white shadow-sm">
                <CheckCircleIcon class="h-3.5 w-3.5" />
                Current best!
              </span>
            </div>
          </div>
        </div>

        <!-- Leaderboard -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div class="px-4 py-3 border-b border-gray-100">
            <h2 class="text-base font-semibold text-gray-900">Leaderboard</h2>
          </div>
          
          <div v-if="leaderboard.length === 0" class="p-6 text-center">
            <TrophyIcon class="mx-auto h-10 w-10 text-gray-300 mb-2" />
            <p class="text-gray-500 text-sm">Loading leaderboard...</p>
          </div>
          
          <div v-else class="divide-y divide-gray-100">
            <div
              v-for="(entry, index) in leaderboard"
              :key="entry.uid"
              class="flex items-center gap-3 px-4 py-3 transition-colors"
              :class="{ 'bg-jello-50/70': entry.uid === currentUserId }"
            >
              <!-- Avatar with Rank Badge -->
              <div class="relative flex-shrink-0">
                <UserAvatar
                  :image-url="entry.photoUrl"
                  :name="entry.displayName"
                  :size="10"
                  bg-color="bg-gray-200"
                  text-color="text-gray-600"
                />
                <!-- Rank badge overlay -->
                <div 
                  class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ring-2 ring-white"
                  :class="getRankClass(index + 1)"
                >
                  {{ index + 1 }}
                </div>
              </div>
              
              <!-- User info -->
              <div class="flex-1 min-w-0">
                <p class="font-medium text-gray-900 truncate">
                  {{ entry.displayName }}
                  <span v-if="entry.uid === currentUserId" class="text-xs text-jello-600 font-normal">(You)</span>
                </p>
                <p v-if="entry.currentStreak > 0" class="text-xs text-gray-500 flex items-center gap-1">
                  <FireIcon class="h-3 w-3 text-sales-fire" />
                  {{ entry.currentStreak }} day streak
                </p>
              </div>
              
              <!-- Points -->
              <div class="text-right flex-shrink-0">
                <p class="font-bold text-gray-900">{{ formatPoints(entry.totalPoints) }}</p>
                <p class="text-xs text-gray-500">points</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Points breakdown -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div class="px-4 py-3 border-b border-gray-100">
            <h3 class="text-base font-semibold text-gray-900">How to Earn Points</h3>
          </div>
          <div class="px-4 py-3 space-y-3">
            <PointsRow label="Complete research" points="+10 pts" />
            <PointsRow label="Send email" points="+20 pts" />
            <PointsRow label="Response received" points="+50 pts" />
            <PointsRow label="Meeting scheduled" points="+100 pts" />
            <PointsRow label="Conversion" points="+500 pts" />
            <div class="border-t border-gray-100 pt-3 mt-3">
              <PointsRow label="Streak bonus" points="+5 pts × streak days" highlight />
            </div>
          </div>
        </div>
      </template>
    </main>

    <!-- Bottom navigation -->
    <BottomNav />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue';
import { 
  FireIcon, 
  TrophyIcon, 
  UserGroupIcon, 
  EnvelopeIcon,
  SparklesIcon,
  CheckCircleIcon
} from '@heroicons/vue/24/outline';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import { useSalesUserStore } from '@/store/salesUser.store';
import { useAuth } from '@/composables/useAuth';
import UiLoading from '@/components/ui/UiLoading.vue';
import UserAvatar from '@/components/ui/UserAvatar.vue';
import BottomNav from '@/components/layout/BottomNav.vue';
import StatCard from '@/components/stats/StatCard.vue';
import type { LeaderboardEntry } from '@/types';

const salesUserStore = useSalesUserStore();
const { user } = useAuth();

// Simple inline component for points rows
const PointsRow = (props: { label: string; points: string; highlight?: boolean }) => {
  return h('div', { class: 'flex justify-between items-center text-sm' }, [
    h('span', { class: 'text-gray-600' }, props.label),
    h('span', { 
      class: props.highlight 
        ? 'font-semibold text-sales-fire' 
        : 'font-medium text-gray-900'
    }, props.points)
  ]);
};

// State
const isLoading = ref(true);
const leaderboard = ref<LeaderboardEntry[]>([]);

// Computed
const currentUserId = computed(() => user.value?.uid);
const currentStreak = computed(() => salesUserStore.salesUser?.currentStreak || 0);
const longestStreak = computed(() => salesUserStore.salesUser?.longestStreak || 0);
const totalPoints = computed(() => salesUserStore.salesUser?.totalPoints || 0);
const totalContacts = computed(() => salesUserStore.salesUser?.totalContacts || 0);
const totalEmailsSent = computed(() => salesUserStore.salesUser?.totalEmailsSent || 0);

// Lifecycle
onMounted(async () => {
  isLoading.value = true;
  
  try {
    // Load sales user if not already loaded
    if (!salesUserStore.salesUser) {
      await salesUserStore.loadSalesUser();
    }
    
    // Load leaderboard
    await loadLeaderboard();
  } finally {
    isLoading.value = false;
  }
});

// Methods
function formatPoints(points: number): string {
  if (points >= 1000) {
    return `${(points / 1000).toFixed(1)}k`;
  }
  return points.toString();
}

function getRankClass(rank: number): string {
  switch (rank) {
    case 1:
      return 'bg-sales-gold text-white shadow-sm';
    case 2:
      return 'bg-gray-400 text-white';
    case 3:
      return 'bg-amber-700 text-white';
    default:
      return 'bg-gray-200 text-gray-600';
  }
}

async function loadLeaderboard(): Promise<void> {
  try {
    const usersRef = collection(db, 'sales_users');
    const q = query(usersRef, orderBy('totalPoints', 'desc'), limit(20));
    const snapshot = await getDocs(q);
    
    leaderboard.value = snapshot.docs.map((doc, index) => ({
      rank: index + 1,
      uid: doc.id,
      displayName: doc.data().displayName || 'Anonymous',
      photoUrl: doc.data().photoUrl,
      totalPoints: doc.data().totalPoints || 0,
      currentStreak: doc.data().currentStreak || 0
    }));
    
    console.debug('[StatsView] Loaded leaderboard:', leaderboard.value.length);
  } catch (err) {
    console.error('[StatsView] Load leaderboard error:', err);
  }
}
</script>

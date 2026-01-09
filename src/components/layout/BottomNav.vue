<template>
  <nav class="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 safe-area-bottom z-50">
    <div class="max-w-lg mx-auto px-4">
      <div class="flex justify-around py-2">
        <router-link
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="relative flex flex-col items-center py-2 px-3 rounded-lg transition-colors"
          :class="[
            isActive(item.to)
              ? 'text-jello-600'
              : 'text-gray-500 hover:text-gray-700'
          ]"
        >
          <component 
            :is="item.icon" 
            class="h-6 w-6"
            :class="{ 'animate-fire-pulse text-sales-fire': item.to === '/pack' && currentStreak > 0 && isActive(item.to) }"
          />
          <span class="text-xs mt-1 font-medium">{{ item.label }}</span>
          <!-- Streak badge -->
          <span 
            v-if="item.to === '/pack' && currentStreak > 0"
            class="absolute -top-0.5 right-0 bg-sales-fire text-white text-2xs font-bold rounded-full min-w-[1.125rem] h-[1.125rem] px-1 flex items-center justify-center"
          >
            {{ currentStreak }}
          </span>
          <!-- Mail unread badge -->
          <span 
            v-if="item.to === '/mail' && unreadCount > 0"
            class="absolute -top-0.5 right-0 bg-jello-600 text-white text-2xs font-bold rounded-full min-w-[1.125rem] h-[1.125rem] px-1 flex items-center justify-center"
          >
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </span>
        </router-link>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { 
  RectangleStackIcon, 
  ChartBarIcon, 
  UserGroupIcon,
  EnvelopeIcon,
  Cog6ToothIcon,
  BuildingOffice2Icon
} from '@heroicons/vue/24/outline';
import {
  RectangleStackIcon as RectangleStackIconSolid,
  ChartBarIcon as ChartBarIconSolid,
  UserGroupIcon as UserGroupIconSolid,
  EnvelopeIcon as EnvelopeIconSolid,
  Cog6ToothIcon as Cog6ToothIconSolid,
  BuildingOffice2Icon as BuildingOffice2IconSolid
} from '@heroicons/vue/24/solid';
import { useSalesUserStore } from '@/store/salesUser.store';
import { useMailStore } from '@/store/mail.store';

const route = useRoute();
const salesUserStore = useSalesUserStore();
const mailStore = useMailStore();

const currentStreak = computed(() => salesUserStore.salesUser?.currentStreak || 0);
const unreadCount = computed(() => mailStore.unreadCount);

// Load threads on mount to get unread count
onMounted(() => {
  mailStore.loadThreads();
});

const navItems = computed(() => [
  {
    to: '/pack',
    label: 'Pack',
    icon: isActive('/pack') ? RectangleStackIconSolid : RectangleStackIcon
  },
  {
    to: '/organizations',
    label: 'Orgs',
    icon: isActive('/organizations') ? BuildingOffice2IconSolid : BuildingOffice2Icon
  },
  {
    to: '/mail',
    label: 'Mail',
    icon: isActive('/mail') ? EnvelopeIconSolid : EnvelopeIcon
  },
  {
    to: '/contacts',
    label: 'Contacts',
    icon: isActive('/contacts') ? UserGroupIconSolid : UserGroupIcon
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: isActive('/settings') ? Cog6ToothIconSolid : Cog6ToothIcon
  }
]);

function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(path + '/');
}
</script>

<style scoped>
.safe-area-bottom {
  padding-bottom: env(safe-area-inset-bottom);
}
</style>


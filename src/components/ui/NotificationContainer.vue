<template>
  <Teleport to="body">
    <div class="notifications-container">
      <NotificationToast
        v-for="notification in activeNotifications"
        :key="notification.id"
        :notification="notification"
      />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useApplicationStore } from '@/store/application.store';
import NotificationToast from './NotificationToast.vue';

const applicationStore = useApplicationStore();

const activeNotifications = computed(() => applicationStore.activeNotifications);
</script>

<style scoped>
.notifications-container {
  pointer-events: none;
  position: fixed;
  inset: 0;
  z-index: 9999;
}
</style>


<template>
  <div class="min-h-screen bg-jello-50">
    <RouterView />
    <!-- Global notification container -->
    <NotificationContainer />
    <!-- Dev tools (only visible in dev mode) -->
    <DevTools />
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import NotificationContainer from '@/components/ui/NotificationContainer.vue';
import DevTools from '@/components/dev/DevTools.vue';
</script>

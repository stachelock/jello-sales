<template>
  <div
    class="bg-white rounded-xl border border-gray-200 p-4 cursor-pointer hover:shadow-md transition-shadow"
    :class="{ 'border-l-4 border-l-jello-600': thread.hasUnread }"
    @click="$emit('click')"
  >
    <div class="flex items-start gap-3">
      <!-- Avatar/Status indicator -->
      <div class="relative flex-shrink-0">
        <!-- Owner avatar (for team view) -->
        <div
          v-if="showOwner"
          class="w-10 h-10 rounded-full bg-gradient-to-br from-jello-400 to-jello-600 flex items-center justify-center text-white font-semibold text-sm"
        >
          {{ ownerInitials }}
        </div>
        
        <!-- Prospect indicator (for my view) -->
        <div
          v-else
          class="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center"
        >
          <UserIcon class="h-5 w-5 text-gray-500" />
        </div>
        
        <!-- Status dot -->
        <div
          class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white"
          :class="statusColor"
        />
      </div>
      
      <!-- Content -->
      <div class="flex-1 min-w-0">
        <!-- Header row -->
        <div class="flex items-start justify-between gap-2 mb-1">
          <div class="min-w-0">
            <!-- Prospect name/email -->
            <h3 class="font-semibold text-gray-900 truncate">
              {{ thread.prospectName || thread.prospectEmail }}
            </h3>
            
            <!-- Organization if available -->
            <p v-if="thread.organizationName" class="text-xs text-gray-500 truncate">
              {{ thread.organizationName }}
              <span v-if="thread.institutionName"> · {{ thread.institutionName }}</span>
            </p>
          </div>
          
          <!-- Time -->
          <span class="text-xs text-gray-400 flex-shrink-0">
            {{ timeAgo }}
          </span>
        </div>
        
        <!-- Subject -->
        <p 
          class="text-sm text-gray-700 truncate mb-1"
          :class="{ 'font-semibold': thread.hasUnread }"
        >
          {{ thread.subject }}
        </p>
        
        <!-- Preview -->
        <p class="text-sm text-gray-500 truncate">
          {{ thread.lastMessagePreview }}
        </p>
        
        <!-- Footer row -->
        <div class="flex items-center gap-2 mt-2">
          <!-- Status badge -->
          <span 
            class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
            :class="statusBadgeClasses"
          >
            {{ statusLabel }}
          </span>
          
          <!-- Message count -->
          <span class="text-xs text-gray-400 flex items-center gap-1">
            <ChatBubbleLeftIcon class="h-3.5 w-3.5" />
            {{ thread.messageCount }}
          </span>
          
          <!-- Owner name (for team view) -->
          <span v-if="showOwner" class="text-xs text-gray-500 ml-auto">
            {{ thread.ownerName }}
          </span>
          
          <!-- Unread indicator -->
          <span 
            v-if="thread.hasUnread"
            class="w-2 h-2 rounded-full bg-jello-600 ml-auto"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { UserIcon, ChatBubbleLeftIcon } from '@heroicons/vue/24/outline';
import type { SalesMailThread } from '@/store/mail.store';

const props = defineProps<{
  thread: SalesMailThread;
  showOwner?: boolean;
}>();

defineEmits<{
  (e: 'click'): void;
}>();

// Computed
const ownerInitials = computed(() => {
  const name = props.thread.ownerName || 'U';
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
});

const statusColor = computed(() => {
  switch (props.thread.status) {
    case 'replied':
      return 'bg-green-500';
    case 'awaiting_reply':
      return 'bg-yellow-500';
    case 'sent':
      return 'bg-blue-500';
    case 'closed':
      return 'bg-gray-400';
    default:
      return 'bg-gray-400';
  }
});

const statusLabel = computed(() => {
  switch (props.thread.status) {
    case 'replied':
      return 'Replied';
    case 'awaiting_reply':
      return 'Awaiting';
    case 'sent':
      return 'Sent';
    case 'closed':
      return 'Closed';
    default:
      return props.thread.status;
  }
});

const statusBadgeClasses = computed(() => {
  switch (props.thread.status) {
    case 'replied':
      return 'bg-green-100 text-green-800';
    case 'awaiting_reply':
      return 'bg-yellow-100 text-yellow-800';
    case 'sent':
      return 'bg-blue-100 text-blue-800';
    case 'closed':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
});

const timeAgo = computed(() => {
  const lastMessageAt = props.thread.lastMessageAt;
  if (!lastMessageAt) return '';
  
  const date = 'toDate' in lastMessageAt ? lastMessageAt.toDate() : new Date(lastMessageAt);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
});
</script>


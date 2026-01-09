<template>
  <div class="flex" :class="isOwn ? 'justify-end' : 'justify-start'">
    <div class="max-w-[85%] rounded-2xl px-4 py-3" :class="[
      isOwn
        ? 'bg-jello-600 text-white rounded-br-sm'
        : 'bg-white border border-gray-200 rounded-bl-sm'
    ]">
      <!-- Sender info (for inbound messages) -->
      <div v-if="!isOwn" class="flex items-center gap-2 mb-1">
        <span class="text-xs font-medium text-gray-900">
          {{ senderName }}
        </span>
        <span class="text-xs text-gray-400">
          {{ formattedTime }}
        </span>
      </div>

      <!-- Sender info (for outbound messages) -->
      <div v-else class="flex items-center justify-end gap-2 mb-1">
        <span class="text-xs text-jello-200">
          {{ formattedTime }}
        </span>
        <span class="text-xs font-medium text-white opacity-90">
          {{ message.sentByName || 'You' }}
        </span>
      </div>

      <!-- Message body -->
      <div class="text-sm whitespace-pre-wrap break-words" :class="isOwn ? 'text-white' : 'text-gray-700'"
        v-html="formattedBody" />

      <!-- Read status (for outbound) -->
      <div v-if="isOwn" class="flex justify-end mt-1">
        <CheckIcon class="h-3.5 w-3.5" :class="message.read ? 'text-jello-200' : 'text-white/50'" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { CheckIcon } from '@heroicons/vue/24/outline';
import type { SalesMailMessage } from '@/store/mail.store';

const props = defineProps<{
  message: SalesMailMessage;
  isOwn?: boolean;
}>();

// Computed
const senderName = computed(() => {
  if (props.isOwn) {
    return props.message.sentByName || 'You';
  }
  // Extract name from email format "Name <email@example.com>"
  const from = props.message.from;
  const match = from?.match(/^(.+?)\s*<[^>]+>$/);
  if (match && match[1]) {
    return match[1].replace(/["']/g, '').trim();
  }
  return props.message.fromEmail || from || 'Unknown';
});

const formattedTime = computed(() => {
  const timestamp = props.message.createdAt;
  if (!timestamp) return '';

  const date = 'toDate' in timestamp ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
});

const formattedBody = computed(() => {
  // Show plain text body, or strip HTML if only HTML is available
  let text = props.message.body || '';

  // If we have HTML but no plain text, try to strip it
  if (!text && props.message.html) {
    // Simple HTML stripping - in production you'd want a proper sanitizer
    text = props.message.html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<li>/gi, '\n• ')
      .replace(/<\/li>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Format bullet points (• or -)
  text = text.replace(/^[•-]\s*/gm, '• ');

  // Clean up excessive whitespace
  text = text.replace(/\n{3,}/g, '\n\n');

  // Convert URLs to links with proper styling
  const urlRegex = /(https?:\/\/[^\s<]+)/g;
  const linkClass = props.isOwn ? 'underline text-white/90' : 'underline text-jello-600';
  text = text.replace(urlRegex, `<a href="$1" target="_blank" rel="noopener" class="${linkClass}">$1</a>`);

  return text;
});
</script>

<template>
  <div class="min-h-screen bg-jello-50 flex flex-col">
    <!-- Header -->
    <AppHeader 
      :title="currentThread?.prospectName || currentThread?.prospectEmail || 'Loading...'"
      :subtitle="threadSubtitle"
      :show-back-button="true"
    >
      <template #actions>
        <!-- Actions menu -->
        <div class="relative z-50">
          <button
            @click="showActions = !showActions"
            class="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <EllipsisVerticalIcon class="h-5 w-5 text-gray-600" />
          </button>
          
          <!-- Click outside to close -->
          <div
            v-if="showActions"
            class="fixed inset-0"
            @click="showActions = false"
          />
          
          <!-- Dropdown -->
          <div
            v-if="showActions"
            class="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 py-1"
          >
            <button
              v-if="currentThread?.status !== 'closed'"
              @click="markAsClosed"
              class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Mark as Closed
            </button>
            <button
              v-else
              @click="reopenThread(); showActions = false"
              class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Reopen Thread
            </button>
            <button
              v-if="currentThread?.salesOutreachId"
              @click="viewOutreach"
              class="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              View Outreach Details
            </button>
          </div>
        </div>
      </template>
      <template #subheader>
        <!-- Subject -->
        <p class="text-sm text-gray-600">
          {{ currentThread?.subject || '' }}
        </p>
        
        <!-- Status badge -->
        <div class="mt-2 flex items-center gap-2">
          <span 
            v-if="currentThread"
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
            :class="statusBadgeClasses"
          >
            {{ statusLabel }}
          </span>
          <span class="text-xs text-gray-400">
            {{ currentThread?.messageCount || 0 }} messages
          </span>
        </div>
      </template>
    </AppHeader>

    <!-- Messages -->
    <main class="flex-1 overflow-y-auto max-w-lg mx-auto w-full px-4 py-4">
      <!-- Loading -->
      <div v-if="isLoadingMessages" class="flex justify-center py-8">
        <UiLoading size="lg" theme="primary" />
      </div>

      <!-- Error state -->
      <div v-else-if="mailStore.error" class="text-center py-16">
        <div class="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
          <ExclamationCircleIcon class="h-8 w-8 text-red-400" />
        </div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2">Failed to load messages</h2>
        <p class="text-gray-600 text-sm max-w-xs mx-auto mb-4">
          {{ mailStore.error }}
        </p>
      </div>

      <!-- Messages list -->
      <div v-else class="space-y-4">
        <MailMessageBubble
          v-for="message in messages"
          :key="message.id"
          :message="message"
          :is-own="message.type === 'outbound'"
        />
      </div>
    </main>

    <!-- Reply composer (fixed at bottom) - hidden when closed -->
    <div v-if="currentThread?.status !== 'closed'" class="bg-white border-t border-gray-200 p-4 max-w-lg mx-auto w-full">
      <form @submit.prevent="sendReply" class="flex gap-2">
        <input
          v-model="replyText"
          type="text"
          placeholder="Type your reply..."
          class="flex-1 rounded-xl border-gray-300 focus:border-jello-500 focus:ring-jello-500 px-4 py-3"
          :disabled="isSending"
        />
        <button
          type="submit"
          :disabled="!replyText.trim() || isSending"
          class="p-3 rounded-xl bg-jello-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-jello-700 transition-colors"
        >
          <PaperAirplaneIcon v-if="!isSending" class="h-5 w-5" />
          <UiLoading v-else size="sm" theme="light" />
        </button>
      </form>
    </div>

    <!-- Closed thread notice -->
    <div v-else class="bg-gray-50 border-t border-gray-200 p-4 max-w-lg mx-auto w-full">
      <div class="flex items-center justify-between">
        <p class="text-sm text-gray-500">This conversation is closed</p>
        <button
          @click="reopenThread"
          class="text-sm font-medium text-jello-600 hover:text-jello-700 transition-colors"
        >
          Reopen
        </button>
      </div>
    </div>

    <!-- Outreach Detail Modal -->
    <OutreachDetailModal
      :open="showOutreachModal"
      :outreach-id="currentThread?.salesOutreachId || null"
      @close="showOutreachModal = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { 
  EllipsisVerticalIcon, 
  PaperAirplaneIcon,
  ExclamationCircleIcon 
} from '@heroicons/vue/24/outline';
import { useMailStore } from '@/store/mail.store';
import { useApplicationStore } from '@/store/application.store';
import UiLoading from '@/components/ui/UiLoading.vue';
import AppHeader from '@/components/layout/AppHeader.vue';
import MailMessageBubble from '@/components/mail/MailMessageBubble.vue';
import OutreachDetailModal from '@/components/mail/OutreachDetailModal.vue';

const route = useRoute();
const router = useRouter();
const mailStore = useMailStore();
const applicationStore = useApplicationStore();

// State
const replyText = ref('');
const isSending = ref(false);
const showActions = ref(false);
const showOutreachModal = ref(false);

// Computed
const threadId = computed(() => route.params.threadId as string);
const currentThread = computed(() => mailStore.currentThread);
const messages = computed(() => mailStore.messages);
const isLoadingMessages = computed(() => mailStore.isLoadingMessages);

const threadSubtitle = computed(() => {
  if (!currentThread.value?.organizationName) return undefined;
  let subtitle = currentThread.value.organizationName;
  if (currentThread.value.institutionName) {
    subtitle += ` · ${currentThread.value.institutionName}`;
  }
  return subtitle;
});

const statusLabel = computed(() => {
  switch (currentThread.value?.status) {
    case 'replied':
      return 'Replied';
    case 'awaiting_reply':
      return 'Awaiting Reply';
    case 'sent':
      return 'Sent';
    case 'closed':
      return 'Closed';
    default:
      return currentThread.value?.status || '';
  }
});

const statusBadgeClasses = computed(() => {
  switch (currentThread.value?.status) {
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

// Actions
async function sendReply(): Promise<void> {
  if (!replyText.value.trim() || isSending.value) return;
  
  isSending.value = true;
  
  try {
    await mailStore.sendReply(threadId.value, replyText.value);
    replyText.value = '';
    applicationStore.success('Reply Sent', 'Your message has been sent.');
  } catch (err: any) {
    console.error('[MailThreadView] Send reply error:', err);
    applicationStore.error('Send Failed', err.message || 'Failed to send reply.');
  } finally {
    isSending.value = false;
  }
}

async function markAsClosed(): Promise<void> {
  showActions.value = false;
  
  try {
    await mailStore.updateThreadStatus(threadId.value, 'closed');
    applicationStore.success('Thread Closed', 'This conversation has been marked as closed.');
  } catch (err) {
    applicationStore.error('Update Failed', 'Failed to update thread status.');
  }
}

async function reopenThread(): Promise<void> {
  try {
    await mailStore.updateThreadStatus(threadId.value, 'awaiting_reply');
    applicationStore.success('Thread Reopened', 'You can now reply to this conversation.');
  } catch (err) {
    applicationStore.error('Update Failed', 'Failed to reopen thread.');
  }
}

function viewOutreach(): void {
  showActions.value = false;
  showOutreachModal.value = true;
}

// Lifecycle
onMounted(() => {
  if (threadId.value) {
    mailStore.loadThread(threadId.value);
  }
});

// Watch for route changes
watch(threadId, (newId) => {
  if (newId) {
    mailStore.loadThread(newId);
  }
});

onUnmounted(() => {
  // Cleanup is handled by mail store
});
</script>


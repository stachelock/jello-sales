<template>
  <TransitionRoot appear :show="open" as="template">
    <Dialog as="div" class="relative z-50" @close="$emit('close')">
      <!-- Backdrop -->
      <TransitionChild
        as="template"
        enter="ease-out duration-300"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="ease-in duration-200"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-gray-900/60 backdrop-blur-sm" />
      </TransitionChild>

      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div class="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4">
          <TransitionChild
            as="template"
            enter="ease-out duration-300"
            enter-from="opacity-0 translate-y-full sm:translate-y-4 sm:scale-95"
            enter-to="opacity-100 translate-y-0 sm:scale-100"
            leave="ease-in duration-200"
            leave-from="opacity-100 translate-y-0 sm:scale-100"
            leave-to="opacity-0 translate-y-full sm:translate-y-4 sm:scale-95"
          >
            <DialogPanel class="relative w-full max-w-lg transform overflow-hidden rounded-t-2xl sm:rounded-2xl bg-white shadow-xl transition-all">
              <!-- Header -->
              <div class="bg-gradient-to-r from-jello-600 to-jello-700 px-6 py-5">
                <div class="flex items-start justify-between gap-3">
                  <div class="flex-1 min-w-0">
                    <DialogTitle class="text-lg font-bold text-white truncate">
                      Outreach Details
                    </DialogTitle>
                    <p v-if="outreach?.targetName" class="text-sm text-white/80 truncate mt-0.5">
                      {{ outreach.targetName }}
                    </p>
                  </div>
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                    @click="$emit('close')"
                  >
                    <XMarkIcon class="h-5 w-5" />
                  </button>
                </div>
              </div>

              <!-- Loading state -->
              <div v-if="isLoading" class="px-6 py-12 flex justify-center">
                <UiLoading size="lg" theme="primary" />
              </div>

              <!-- Error state -->
              <div v-else-if="error" class="px-6 py-8 text-center">
                <ExclamationCircleIcon class="h-12 w-12 mx-auto text-red-400 mb-3" />
                <p class="text-gray-600">{{ error }}</p>
              </div>

              <!-- Content -->
              <div v-else-if="outreach" class="px-6 py-5 space-y-5 max-h-[60vh] overflow-y-auto">
                <!-- Status -->
                <div class="flex items-center gap-3">
                  <span 
                    class="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium"
                    :class="statusBadgeClass"
                  >
                    {{ formatStatus(outreach.status) }}
                  </span>
                  <span 
                    v-if="outreach.researchGrade"
                    class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-amber-100 text-amber-700"
                  >
                    <StarIcon class="h-4 w-4" />
                    {{ outreach.researchGrade }}/5 Research
                  </span>
                </div>

                <!-- Organization Info -->
                <div class="bg-gray-50 rounded-xl p-4 space-y-3">
                  <h4 class="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <BuildingOffice2Icon class="h-4 w-4 text-gray-500" />
                    Organization
                  </h4>
                  <div class="space-y-1 text-sm">
                    <p class="text-gray-700 font-medium">{{ outreach.organizationName }}</p>
                    <p class="text-gray-500">{{ outreach.institutionName }}</p>
                  </div>
                </div>

                <!-- Contact Info -->
                <div class="bg-gray-50 rounded-xl p-4 space-y-3">
                  <h4 class="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <UserIcon class="h-4 w-4 text-gray-500" />
                    Contact
                  </h4>
                  <div class="space-y-2 text-sm">
                    <p class="text-gray-700 font-medium">{{ outreach.contactName }}</p>
                    <p v-if="outreach.contactPosition" class="text-gray-500">{{ outreach.contactPosition }}</p>
                    <a 
                      v-if="outreach.contactEmail"
                      :href="`mailto:${outreach.contactEmail}`"
                      class="text-jello-600 hover:text-jello-700 flex items-center gap-1.5"
                    >
                      <EnvelopeIcon class="h-4 w-4" />
                      {{ outreach.contactEmail }}
                    </a>
                    <a 
                      v-if="outreach.contactPhone"
                      :href="`tel:${outreach.contactPhone}`"
                      class="text-jello-600 hover:text-jello-700 flex items-center gap-1.5"
                    >
                      <PhoneIcon class="h-4 w-4" />
                      {{ outreach.contactPhone }}
                    </a>
                  </div>
                </div>

                <!-- Email Info (if sent) -->
                <div v-if="outreach.emailSubject || outreach.emailContent" class="bg-gray-50 rounded-xl p-4 space-y-3">
                  <h4 class="text-sm font-medium text-gray-900 flex items-center gap-2">
                    <EnvelopeIcon class="h-4 w-4 text-gray-500" />
                    Email Sent
                  </h4>
                  <div class="space-y-2">
                    <p v-if="outreach.emailSubject" class="text-sm font-medium text-gray-700">
                      Subject: {{ outreach.emailSubject }}
                    </p>
                    <p v-if="outreach.sentAt" class="text-xs text-gray-500">
                      Sent {{ formatDate(outreach.sentAt) }}
                    </p>
                    <div 
                      v-if="outreach.emailContent" 
                      class="mt-3 p-3 bg-white rounded-lg border border-gray-200 text-sm text-gray-600 max-h-40 overflow-y-auto"
                    >
                      <div v-html="outreach.emailContent" />
                    </div>
                  </div>
                </div>

                <!-- Timestamps -->
                <div class="text-xs text-gray-400 space-y-1">
                  <p v-if="outreach.createdAt">Created: {{ formatDate(outreach.createdAt) }}</p>
                  <p v-if="outreach.trackingId">Tracking ID: {{ outreach.trackingId }}</p>
                </div>
              </div>

              <!-- No data state -->
              <div v-else class="px-6 py-8 text-center">
                <DocumentTextIcon class="h-12 w-12 mx-auto text-gray-300 mb-3" />
                <p class="text-gray-500">No outreach data found</p>
              </div>

              <!-- Footer -->
              <div class="px-6 py-4 bg-gray-50 border-t border-gray-100">
                <button
                  type="button"
                  class="w-full px-4 py-2.5 text-sm font-medium text-gray-700 hover:text-gray-900 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  @click="$emit('close')"
                >
                  Close
                </button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { 
  Dialog, 
  DialogPanel, 
  DialogTitle, 
  TransitionChild, 
  TransitionRoot 
} from '@headlessui/vue';
import { 
  XMarkIcon,
  BuildingOffice2Icon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  StarIcon,
  ExclamationCircleIcon,
  DocumentTextIcon
} from '@heroicons/vue/24/outline';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import UiLoading from '@/components/ui/UiLoading.vue';
import type { SalesOutreach, OutreachStatus } from '@/types';
import type { Timestamp } from 'firebase/firestore';

const props = defineProps<{
  open: boolean;
  outreachId: string | null;
}>();

defineEmits<{
  close: [];
}>();

const outreach = ref<SalesOutreach | null>(null);
const isLoading = ref(false);
const error = ref<string | null>(null);

const statusBadgeClass = computed(() => {
  switch (outreach.value?.status) {
    case 'emailed':
      return 'bg-blue-100 text-blue-700';
    case 'responded':
      return 'bg-green-100 text-green-700';
    case 'converted':
      return 'bg-purple-100 text-purple-700';
    case 'researched':
    default:
      return 'bg-gray-100 text-gray-700';
  }
});

function formatStatus(status: OutreachStatus): string {
  switch (status) {
    case 'emailed': return 'Email Sent';
    case 'responded': return 'Responded';
    case 'converted': return 'Converted';
    case 'researched': return 'Researched';
    default: return status;
  }
}

function formatDate(timestamp: Timestamp | undefined): string {
  if (!timestamp) return '';
  const date = timestamp.toDate();
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

async function loadOutreach(id: string): Promise<void> {
  isLoading.value = true;
  error.value = null;
  outreach.value = null;

  try {
    const docRef = doc(db, 'sales_outreach', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      outreach.value = {
        id: docSnap.id,
        ...docSnap.data()
      } as SalesOutreach;
    } else {
      error.value = 'Outreach record not found';
    }
  } catch (err: any) {
    console.error('[OutreachDetailModal] Load error:', err);
    error.value = err.message || 'Failed to load outreach details';
  } finally {
    isLoading.value = false;
  }
}

// Watch for modal open/close and outreachId changes
watch(
  () => [props.open, props.outreachId],
  ([isOpen, id]) => {
    if (isOpen && id) {
      loadOutreach(id as string);
    } else if (!isOpen) {
      // Reset state when closing
      outreach.value = null;
      error.value = null;
    }
  },
  { immediate: true }
);
</script>


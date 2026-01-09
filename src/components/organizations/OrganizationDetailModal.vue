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
                      {{ salesTarget?.organizationName || salesTarget?.name }}
                    </DialogTitle>
                    <p class="text-sm text-white/80 truncate mt-0.5">
                      {{ salesTarget?.institutionName }}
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

              <!-- Content -->
              <div class="px-6 py-5 space-y-5 max-h-[60vh] overflow-y-auto">
                <!-- Type & Conference -->
                <div class="flex flex-wrap gap-2">
                  <span 
                    v-if="salesTarget?.type"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-gray-100 text-gray-700"
                  >
                    <BuildingOffice2Icon class="h-4 w-4" />
                    {{ formatType(salesTarget.type) }}
                  </span>
                  <span 
                    v-if="salesTarget?.conference"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-jello-100 text-jello-700"
                  >
                    <AcademicCapIcon class="h-4 w-4" />
                    {{ salesTarget.conference }}
                  </span>
                </div>

                <!-- Location -->
                <div v-if="locationText" class="flex items-start gap-3">
                  <div class="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                    <MapPinIcon class="h-4 w-4 text-gray-500" />
                  </div>
                  <div>
                    <h4 class="text-sm font-medium text-gray-900">Location</h4>
                    <p class="text-sm text-gray-600">{{ locationText }}</p>
                  </div>
                </div>

                <!-- Tags -->
                <div v-if="salesTarget?.tags && salesTarget.tags.length > 0">
                  <h4 class="text-sm font-medium text-gray-900 mb-2">Tags</h4>
                  <div class="flex flex-wrap gap-2">
                    <span
                      v-for="tag in salesTarget.tags"
                      :key="tag"
                      class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
                      :class="getTagClass(tag)"
                    >
                      {{ formatTag(tag) }}
                    </span>
                  </div>
                </div>

                <!-- Contact Info -->
                <div v-if="salesTarget?.hasContacts">
                  <h4 class="text-sm font-medium text-gray-900 mb-2">Primary Contact</h4>
                  <div class="bg-gray-50 rounded-xl p-4 space-y-2">
                    <div v-if="salesTarget.primaryContactName" class="flex items-center gap-2">
                      <UserIcon class="h-4 w-4 text-gray-400" />
                      <span class="text-sm text-gray-700">{{ salesTarget.primaryContactName }}</span>
                    </div>
                    <div v-if="salesTarget.primaryContactEmail" class="flex items-center gap-2">
                      <EnvelopeIcon class="h-4 w-4 text-gray-400" />
                      <a 
                        :href="`mailto:${salesTarget.primaryContactEmail}`"
                        class="text-sm text-jello-600 hover:text-jello-700"
                      >
                        {{ salesTarget.primaryContactEmail }}
                      </a>
                    </div>
                  </div>
                </div>

                <!-- No Contact Info -->
                <div v-else class="bg-amber-50 border border-amber-100 rounded-xl p-4">
                  <div class="flex items-start gap-3">
                    <ExclamationTriangleIcon class="h-5 w-5 text-amber-500 flex-shrink-0" />
                    <div>
                      <h4 class="text-sm font-medium text-amber-800">Research Needed</h4>
                      <p class="text-sm text-amber-700 mt-1">
                        This organization doesn't have contact information yet. 
                        Help improve the database by researching and adding contacts!
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Social Links -->
                <div v-if="salesTarget?.website || salesTarget?.hasInstagram || salesTarget?.hasFacebook">
                  <h4 class="text-sm font-medium text-gray-900 mb-2">Links</h4>
                  <div class="flex flex-wrap gap-2">
                    <a
                      v-if="salesTarget.website"
                      :href="salesTarget.website"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 text-sm transition-colors"
                    >
                      <GlobeAltIcon class="h-4 w-4" />
                      Website
                    </a>
                  </div>
                </div>

                <!-- Data Quality Notice -->
                <div class="bg-jello-50 border border-jello-100 rounded-xl p-4">
                  <div class="flex items-start gap-3">
                    <SparklesIcon class="h-5 w-5 text-jello-500 flex-shrink-0" />
                    <div>
                      <h4 class="text-sm font-medium text-jello-800">Earn Points!</h4>
                      <p class="text-sm text-jello-700 mt-1">
                        Update organization data to earn points. Every improvement helps the community!
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Footer -->
              <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  class="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                  @click="$emit('close')"
                >
                  Close
                </button>
                <button
                  type="button"
                  class="px-4 py-2 text-sm font-medium text-white bg-jello-600 hover:bg-jello-700 rounded-lg transition-colors flex items-center gap-2"
                  @click="$emit('edit')"
                >
                  <PencilSquareIcon class="h-4 w-4" />
                  Edit Organization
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
import { computed } from 'vue';
import { 
  Dialog, 
  DialogPanel, 
  DialogTitle, 
  TransitionChild, 
  TransitionRoot 
} from '@headlessui/vue';
import { 
  XMarkIcon,
  MapPinIcon,
  BuildingOffice2Icon,
  AcademicCapIcon,
  UserIcon,
  EnvelopeIcon,
  GlobeAltIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  PencilSquareIcon
} from '@heroicons/vue/24/outline';
import type { SalesTarget } from '@/types';

const props = defineProps<{
  open: boolean;
  salesTarget: SalesTarget | null;
}>();

defineEmits<{
  close: [];
  edit: [];
}>();

const locationText = computed(() => {
  if (!props.salesTarget) return '';
  const parts: string[] = [];
  if (props.salesTarget.city) parts.push(props.salesTarget.city);
  if (props.salesTarget.state) parts.push(props.salesTarget.state);
  return parts.join(', ');
});

function formatType(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

function formatTag(tag: string): string {
  return tag.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function getTagClass(tag: string): string {
  const tagLower = tag.toLowerCase();
  
  if (tagLower === 'sorority' || tagLower === 'panhellenic') {
    return 'bg-pink-100 text-pink-700';
  }
  if (tagLower === 'fraternity' || tagLower === 'ifc') {
    return 'bg-blue-100 text-blue-700';
  }
  if (tagLower === 'nphc' || tagLower === 'divine_nine') {
    return 'bg-purple-100 text-purple-700';
  }
  if (tagLower === 'service' || tagLower === 'civic') {
    return 'bg-green-100 text-green-700';
  }
  if (tagLower === 'honor_society' || tagLower === 'professional') {
    return 'bg-amber-100 text-amber-700';
  }
  
  return 'bg-gray-100 text-gray-700';
}
</script>


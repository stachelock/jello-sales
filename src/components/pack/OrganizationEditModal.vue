<template>
  <TransitionRoot appear :show="isOpen" as="template">
    <Dialog as="div" class="relative z-50" @close="handleClose">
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
        <div class="fixed inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" />
      </TransitionChild>

      <div class="fixed inset-0 z-10 overflow-y-auto">
        <div class="flex min-h-full items-center justify-center p-4">
          <TransitionChild
            as="template"
            enter="ease-out duration-300"
            enter-from="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            enter-to="opacity-100 translate-y-0 sm:scale-100"
            leave="ease-in duration-200"
            leave-from="opacity-100 translate-y-0 sm:scale-100"
            leave-to="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
          >
            <DialogPanel class="relative w-full max-w-lg transform overflow-hidden rounded-2xl bg-white shadow-xl transition-all">
              <!-- Header -->
              <div class="bg-gradient-to-r from-jello-600 to-jello-700 px-6 py-4">
                <div class="flex items-center justify-between">
                  <div>
                    <DialogTitle class="text-lg font-bold text-white">
                      Edit Organization
                    </DialogTitle>
                    <p class="text-sm text-white/80 mt-0.5">{{ organizationName }}</p>
                  </div>
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                    @click="handleClose"
                  >
                    <XMarkIcon class="h-5 w-5" />
                  </button>
                </div>
              </div>

              <!-- Loading state -->
              <div v-if="isLoadingOrg" class="px-6 py-12 flex flex-col items-center justify-center">
                <div class="animate-spin rounded-full h-8 w-8 border-2 border-jello-600 border-t-transparent"></div>
                <p class="mt-3 text-sm text-gray-500">Loading organization...</p>
              </div>

              <!-- Form -->
              <form v-else @submit.prevent="handleSubmit" class="px-6 py-5 space-y-5 max-h-[60vh] overflow-y-auto">
                <!-- Name -->
                <div>
                  <label for="org-name" class="block text-sm font-medium text-gray-700 mb-1.5">
                    Organization Name
                  </label>
                  <input
                    id="org-name"
                    v-model="formData.name"
                    type="text"
                    class="w-full rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500"
                    placeholder="Enter organization name"
                  />
                </div>

                <!-- Type -->
                <div>
                  <label for="org-type" class="block text-sm font-medium text-gray-700 mb-1.5">
                    Type
                  </label>
                  <select
                    id="org-type"
                    v-model="formData.type"
                    class="w-full rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500"
                  >
                    <option value="">Select type...</option>
                    <option v-for="opt in typeOptions" :key="opt.value" :value="opt.value">
                      {{ opt.label }}
                    </option>
                  </select>
                </div>

                <!-- Aliases -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">
                    Aliases
                  </label>
                  <div class="space-y-2">
                    <div 
                      v-for="(alias, index) in formData.aliases" 
                      :key="index"
                      class="flex items-center gap-2"
                    >
                      <input
                        v-model="formData.aliases[index]"
                        type="text"
                        class="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500"
                        placeholder="Alias name"
                      />
                      <button
                        type="button"
                        class="p-2 text-gray-400 hover:text-red-500 transition-colors"
                        @click="removeAlias(index)"
                      >
                        <TrashIcon class="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 text-sm text-jello-600 hover:text-jello-700 font-medium"
                      @click="addAlias"
                    >
                      <PlusIcon class="h-4 w-4" />
                      Add Alias
                    </button>
                  </div>
                </div>

                <!-- Tags -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1.5">
                    Tags
                  </label>
                  <div class="space-y-2">
                    <div class="flex flex-wrap gap-2">
                      <span 
                        v-for="(tag, index) in formData.tags" 
                        :key="index"
                        class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm bg-gray-100 text-gray-700"
                      >
                        {{ tag }}
                        <button
                          type="button"
                          class="text-gray-400 hover:text-red-500"
                          @click="removeTag(index)"
                        >
                          <XMarkIcon class="h-3.5 w-3.5" />
                        </button>
                      </span>
                    </div>
                    <div class="flex gap-2">
                      <input
                        v-model="newTag"
                        type="text"
                        class="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500"
                        placeholder="Add a tag..."
                        @keydown.enter.prevent="addTag"
                      />
                      <button
                        type="button"
                        class="px-3 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                        @click="addTag"
                      >
                        <PlusIcon class="h-4 w-4" />
                      </button>
                    </div>
                    <!-- Tag suggestions -->
                    <div class="flex flex-wrap gap-1.5">
                      <button
                        v-for="suggestion in tagSuggestions"
                        :key="suggestion"
                        type="button"
                        class="px-2 py-0.5 text-xs rounded-full border border-gray-200 text-gray-500 hover:border-jello-300 hover:text-jello-600 transition-colors"
                        :class="{ 'opacity-50 cursor-not-allowed': formData.tags.includes(suggestion) }"
                        :disabled="formData.tags.includes(suggestion)"
                        @click="addTagSuggestion(suggestion)"
                      >
                        {{ suggestion }}
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Website & Links Section -->
                <div class="border-t border-gray-200 pt-4">
                  <div class="flex items-center gap-2 mb-3">
                    <LinkIcon class="h-4 w-4 text-gray-500" />
                    <span class="text-sm font-medium text-gray-700">Website & Links</span>
                  </div>
                  
                  <!-- Primary Website -->
                  <div class="mb-3">
                    <label for="primary-website" class="block text-sm font-medium text-gray-600 mb-1">
                      Primary Website
                    </label>
                    <input
                      id="primary-website"
                      v-model="formData.primaryWebsite"
                      type="url"
                      class="w-full rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500 text-sm"
                      placeholder="https://example.org"
                    />
                  </div>
                  
                  <!-- Additional Links -->
                  <div>
                    <label class="block text-sm font-medium text-gray-600 mb-1.5">
                      Additional Links
                    </label>
                    <div class="space-y-2">
                      <div 
                        v-for="(link, index) in formData.additionalLinks" 
                        :key="index"
                        class="flex items-center gap-2"
                      >
                        <input
                          v-model="link.label"
                          type="text"
                          class="w-1/3 rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500 text-sm"
                          placeholder="Label"
                        />
                        <input
                          v-model="link.url"
                          type="url"
                          class="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500 text-sm"
                          placeholder="https://..."
                        />
                        <button
                          type="button"
                          class="p-2 text-gray-400 hover:text-red-500 transition-colors"
                          @click="removeLink(index)"
                        >
                          <TrashIcon class="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        class="inline-flex items-center gap-1.5 text-sm text-jello-600 hover:text-jello-700 font-medium"
                        @click="addLink"
                      >
                        <PlusIcon class="h-4 w-4" />
                        Add Link
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Social Media Section -->
                <div class="border-t border-gray-200 pt-4">
                  <span class="text-sm font-medium text-gray-700 block mb-3">Social Media</span>
                  <div class="space-y-2.5">
                    <div class="flex items-center gap-3">
                      <label for="instagram" class="text-xs text-gray-500 w-16 flex-shrink-0">Instagram</label>
                      <input
                        id="instagram"
                        v-model="formData.instagram"
                        type="text"
                        class="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500 text-sm"
                        placeholder="@handle"
                      />
                    </div>
                    <div class="flex items-center gap-3">
                      <label for="twitter" class="text-xs text-gray-500 w-16 flex-shrink-0">Twitter/X</label>
                      <input
                        id="twitter"
                        v-model="formData.twitter"
                        type="text"
                        class="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500 text-sm"
                        placeholder="@handle"
                      />
                    </div>
                    <div class="flex items-center gap-3">
                      <label for="facebook" class="text-xs text-gray-500 w-16 flex-shrink-0">Facebook</label>
                      <input
                        id="facebook"
                        v-model="formData.facebook"
                        type="text"
                        class="flex-1 rounded-lg border-gray-300 shadow-sm focus:border-jello-500 focus:ring-jello-500 text-sm"
                        placeholder="Page URL"
                      />
                    </div>
                  </div>
                </div>

                <!-- Approved -->
                <div class="flex items-center gap-3">
                  <input
                    id="org-approved"
                    v-model="formData.approved"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300 text-jello-600 focus:ring-jello-500"
                  />
                  <label for="org-approved" class="text-sm font-medium text-gray-700">
                    Approved Organization
                  </label>
                </div>

                <!-- Error message -->
                <div v-if="error" class="rounded-lg bg-red-50 p-3 border border-red-100">
                  <div class="flex items-start gap-2">
                    <ExclamationTriangleIcon class="h-5 w-5 text-red-400 flex-shrink-0" />
                    <p class="text-sm text-red-700">{{ error }}</p>
                  </div>
                </div>
              </form>

              <!-- Footer -->
              <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  class="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                  @click="handleClose"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  class="px-4 py-2 text-sm font-medium text-white bg-jello-600 hover:bg-jello-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  :disabled="isSaving || isLoadingOrg"
                  @click="handleSubmit"
                >
                  <span v-if="isSaving" class="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
                  {{ isSaving ? 'Saving...' : 'Save Changes' }}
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
import { ref, reactive, computed, watch } from 'vue';
import { 
  Dialog, 
  DialogPanel, 
  DialogTitle, 
  TransitionChild, 
  TransitionRoot 
} from '@headlessui/vue';
import { 
  XMarkIcon, 
  PlusIcon, 
  TrashIcon,
  ExclamationTriangleIcon,
  LinkIcon
} from '@heroicons/vue/24/outline';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import type { SalesTarget, OrganizationType, OrganizationLink } from '@/types';

interface Props {
  open?: boolean;
  salesTarget?: SalesTarget | null;
}

interface OrganizationData {
  id: string;
  name: string;
  type: OrganizationType | null;
  aliases: string[];
  approved: boolean;
  details?: {
    tags?: string[];
    links?: {
      primaryWebsite?: string;
      additionalLinks?: OrganizationLink[];
    };
    socialMedia?: {
      instagram?: string;
      twitter?: string;
      facebook?: string;
      linkedin?: string;
      youtube?: string;
      tiktok?: string;
    };
    [key: string]: unknown;
  };
}

const props = withDefaults(defineProps<Props>(), {
  open: false,
  salesTarget: null
});

const emit = defineEmits<{
  close: [];
  saved: [data: OrganizationData];
}>();

// State
const isLoadingOrg = ref(false);
const isSaving = ref(false);
const error = ref<string | null>(null);
const newTag = ref('');
const originalData = ref<OrganizationData | null>(null);

interface AdditionalLinkForm {
  label: string;
  url: string;
}

const formData = reactive<{
  name: string;
  type: OrganizationType | '';
  aliases: string[];
  tags: string[];
  approved: boolean;
  primaryWebsite: string;
  additionalLinks: AdditionalLinkForm[];
  instagram: string;
  twitter: string;
  facebook: string;
}>({
  name: '',
  type: '',
  aliases: [],
  tags: [],
  approved: false,
  primaryWebsite: '',
  additionalLinks: [],
  instagram: '',
  twitter: '',
  facebook: ''
});

// Computed
const isOpen = computed(() => props.open && props.salesTarget !== null);
const organizationName = computed(() => props.salesTarget?.organizationName || 'Organization');

// Type options
const typeOptions: Array<{ value: OrganizationType; label: string }> = [
  { value: 'collegiate', label: 'Collegiate' },
  { value: 'civic', label: 'Civic' },
  { value: 'religious', label: 'Religious' },
  { value: 'sports', label: 'Sports' },
  { value: 'professional', label: 'Professional' },
  { value: 'hobbyist', label: 'Hobbyist' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'business', label: 'Business' },
  { value: 'nonprofit', label: 'Nonprofit' },
  { value: 'general', label: 'General' }
];

// Common tag suggestions
const tagSuggestions = [
  'sorority',
  'fraternity',
  'panhellenic',
  'nphc',
  'ifc',
  'divine_nine',
  'service',
  'honor_society',
  'professional'
];

// Load organization data when modal opens
watch(() => [props.open, props.salesTarget] as const, async ([open, target]) => {
  if (open && target && typeof target === 'object') {
    await loadOrganization(target.organizationId);
  }
}, { immediate: true });

async function loadOrganization(orgId: string): Promise<void> {
  isLoadingOrg.value = true;
  error.value = null;
  
  try {
    const docRef = doc(db, 'organizations', orgId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data() as OrganizationData;
      originalData.value = { id: docSnap.id, ...data };
      
      // Populate form
      formData.name = data.name || '';
      formData.type = data.type || '';
      formData.aliases = Array.isArray(data.aliases) ? [...data.aliases] : [];
      formData.tags = Array.isArray(data.details?.tags) ? [...data.details.tags] : [];
      formData.approved = Boolean(data.approved);
      
      // Populate links
      formData.primaryWebsite = data.details?.links?.primaryWebsite || '';
      formData.additionalLinks = Array.isArray(data.details?.links?.additionalLinks) 
        ? data.details.links.additionalLinks.map(l => ({ label: l.label, url: l.url }))
        : [];
      
      // Populate social media
      formData.instagram = data.details?.socialMedia?.instagram || '';
      formData.twitter = data.details?.socialMedia?.twitter || '';
      formData.facebook = data.details?.socialMedia?.facebook || '';
    } else {
      // Organization doesn't exist yet - initialize with SalesTarget data
      originalData.value = null;
      formData.name = props.salesTarget?.organizationName || '';
      formData.type = props.salesTarget?.type || '';
      formData.aliases = [];
      formData.tags = Array.isArray(props.salesTarget?.tags) ? [...props.salesTarget.tags] : [];
      formData.approved = false;
      formData.primaryWebsite = props.salesTarget?.website || '';
      formData.additionalLinks = [];
      formData.instagram = '';
      formData.twitter = '';
      formData.facebook = '';
    }
  } catch (err: unknown) {
    console.error('[OrganizationEditModal] Load error:', err);
    error.value = 'Failed to load organization data';
  } finally {
    isLoadingOrg.value = false;
  }
}

function addAlias(): void {
  formData.aliases.push('');
}

function removeAlias(index: number): void {
  formData.aliases.splice(index, 1);
}

function addTag(): void {
  const tag = newTag.value.trim().toLowerCase();
  if (tag && !formData.tags.includes(tag)) {
    formData.tags.push(tag);
    newTag.value = '';
  }
}

function addTagSuggestion(tag: string): void {
  if (!formData.tags.includes(tag)) {
    formData.tags.push(tag);
  }
}

function removeTag(index: number): void {
  formData.tags.splice(index, 1);
}

function addLink(): void {
  formData.additionalLinks.push({ label: '', url: '' });
}

function removeLink(index: number): void {
  formData.additionalLinks.splice(index, 1);
}

async function handleSubmit(): Promise<void> {
  if (!props.salesTarget) return;
  
  isSaving.value = true;
  error.value = null;
  
  try {
    const orgId = props.salesTarget.organizationId;
    const docRef = doc(db, 'organizations', orgId);
    
    // Filter out empty aliases
    const cleanAliases = formData.aliases.filter(a => a.trim() !== '');
    
    // Filter out empty links
    const cleanLinks = formData.additionalLinks.filter(l => l.label.trim() && l.url.trim());
    
    const updateData: Record<string, unknown> = {
      name: formData.name,
      type: formData.type || null,
      aliases: cleanAliases,
      approved: formData.approved,
      'details.tags': formData.tags,
      updatedAt: new Date().toISOString()
    };
    
    // Add links if any are set
    if (formData.primaryWebsite || cleanLinks.length > 0) {
      updateData['details.links.primaryWebsite'] = formData.primaryWebsite || null;
      updateData['details.links.additionalLinks'] = cleanLinks.map(l => ({
        label: l.label,
        url: l.url,
        type: 'resource',
        addedAt: new Date().toISOString()
      }));
    }
    
    // Add social media if any are set
    if (formData.instagram || formData.twitter || formData.facebook) {
      if (formData.instagram) updateData['details.socialMedia.instagram'] = formData.instagram;
      if (formData.twitter) updateData['details.socialMedia.twitter'] = formData.twitter;
      if (formData.facebook) updateData['details.socialMedia.facebook'] = formData.facebook;
    }
    
    await updateDoc(docRef, updateData);
    
    emit('saved', {
      id: orgId,
      name: formData.name,
      type: formData.type as OrganizationType | null,
      aliases: cleanAliases,
      approved: formData.approved,
      details: { 
        tags: formData.tags,
        links: {
          primaryWebsite: formData.primaryWebsite || undefined,
          additionalLinks: cleanLinks
        }
      }
    });
    
    handleClose();
  } catch (err: unknown) {
    console.error('[OrganizationEditModal] Save error:', err);
    error.value = err instanceof Error ? err.message : 'Failed to save changes';
  } finally {
    isSaving.value = false;
  }
}

function handleClose(): void {
  error.value = null;
  newTag.value = '';
  emit('close');
}
</script>


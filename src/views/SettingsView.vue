<template>
  <PageLayout title="Settings">
    <div class="space-y-4">
      <!-- Profile Section -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="px-4 py-3 border-b border-gray-100">
          <h2 class="text-base font-semibold text-gray-900">Profile</h2>
        </div>
        
        <div class="p-4 flex items-center gap-4">
          <UserAvatar
            :image-url="photoUrl"
            :name="displayName"
            :size="16"
            bg-color="bg-jello-100"
            text-color="text-jello-600"
          />
          <div class="flex-1">
            <p class="font-medium text-gray-900">{{ displayName }}</p>
            <p class="text-sm text-gray-500">{{ email }}</p>
          </div>
        </div>
      </div>

      <!-- Signature Section -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 class="text-base font-semibold text-gray-900">Email Signature</h2>
          <button
            v-if="!isEditingSignature"
            @click="startEditSignature"
            class="text-sm text-jello-600 hover:text-jello-700"
          >
            Edit
          </button>
        </div>
        
        <div class="p-4">
          <!-- View mode -->
          <div v-if="!isEditingSignature">
            <div v-if="footerSignature" class="text-sm text-gray-700 space-y-1">
              <p class="font-medium">{{ footerSignature.name }}</p>
              <p v-if="footerSignature.title">{{ footerSignature.title }}</p>
              <p class="text-gray-500">{{ footerSignature.email }}</p>
              <p v-if="footerSignature.phone" class="text-gray-500">{{ footerSignature.phone }}</p>
              <p v-if="footerSignature.calendlyLink" class="text-jello-600">
                {{ footerSignature.calendlyLink }}
              </p>
            </div>
            <div v-else class="text-center py-4">
              <p class="text-gray-500 text-sm">No signature configured</p>
              <button
                @click="startEditSignature"
                class="mt-2 text-sm text-jello-600 hover:text-jello-700"
              >
                Add signature
              </button>
            </div>
          </div>
          
          <!-- Edit mode -->
          <form v-else @submit.prevent="saveSignature" class="space-y-3">
            <div>
              <label for="sigName" class="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                id="sigName"
                v-model="signatureForm.name"
                type="text"
                required
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
            </div>
            
            <div>
              <label for="sigTitle" class="block text-sm font-medium text-gray-700 mb-1">
                Title
              </label>
              <input
                id="sigTitle"
                v-model="signatureForm.title"
                type="text"
                placeholder="e.g., Sales Representative"
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
            </div>
            
            <div>
              <label for="sigEmail" class="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                id="sigEmail"
                v-model="signatureForm.email"
                type="email"
                required
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
            </div>
            
            <div>
              <label for="sigPhone" class="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
              <input
                id="sigPhone"
                v-model="signatureForm.phone"
                type="tel"
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
            </div>
            
            <div>
              <label for="sigCalendly" class="block text-sm font-medium text-gray-700 mb-1">
                Calendly Link (optional)
              </label>
              <input
                id="sigCalendly"
                v-model="signatureForm.calendlyLink"
                type="url"
                placeholder="https://calendly.com/your-link"
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
            </div>
            
            <div class="flex gap-3 pt-2">
              <UiButton
                label="Save Signature"
                theme="primary"
                type="submit"
                :loading="isSavingSignature"
                expanded
              />
              <UiButton
                label="Cancel"
                theme="light"
                type="button"
                @button-click="cancelEditSignature"
              />
            </div>
          </form>
        </div>
      </div>

      <!-- Account Actions -->
      <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div class="px-4 py-3 border-b border-gray-100">
          <h2 class="text-base font-semibold text-gray-900">Account</h2>
        </div>
        
        <div class="divide-y divide-gray-100">
          <button
            @click="handleSignOut"
            class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
          >
            <span class="text-red-600">Sign Out</span>
            <ArrowRightOnRectangleIcon class="h-5 w-5 text-red-600" />
          </button>
        </div>
      </div>

      <!-- App Info -->
      <div class="text-center text-sm text-gray-400 pt-4">
        <p>Shirly Sales v0.1.0</p>
        <p class="mt-1">© {{ new Date().getFullYear() }} Stachelock Labs</p>
      </div>
    </div>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowRightOnRectangleIcon } from '@heroicons/vue/24/outline';
import { useAuth } from '@/composables/useAuth';
import { useSalesUserStore } from '@/store/salesUser.store';
import UiButton from '@/components/ui/UiButton.vue';
import UserAvatar from '@/components/ui/UserAvatar.vue';
import PageLayout from '@/components/layout/PageLayout.vue';
import type { FooterSignature } from '@/types';

const router = useRouter();
const { user, signOut } = useAuth();
const salesUserStore = useSalesUserStore();

// State
const isEditingSignature = ref(false);
const isSavingSignature = ref(false);
const signatureForm = ref<FooterSignature>({
  name: '',
  title: '',
  email: '',
  phone: '',
  calendlyLink: ''
});

// Computed
const displayName = computed(() => 
  salesUserStore.salesUser?.displayName || 
  user.value?.displayName || 
  'Sales Rep'
);

const email = computed(() => 
  salesUserStore.salesUser?.email || 
  user.value?.email || 
  ''
);

const photoUrl = computed(() =>
  salesUserStore.salesUser?.photoUrl ||
  user.value?.photoURL ||
  null
);

const footerSignature = computed(() => salesUserStore.footerSignature);

// Watch for signature changes to populate form
watch(footerSignature, (sig) => {
  if (sig) {
    signatureForm.value = { ...sig };
  }
}, { immediate: true });

// Methods
function startEditSignature(): void {
  if (footerSignature.value) {
    signatureForm.value = { ...footerSignature.value };
  } else {
    signatureForm.value = {
      name: displayName.value,
      title: '',
      email: email.value,
      phone: '',
      calendlyLink: ''
    };
  }
  isEditingSignature.value = true;
}

function cancelEditSignature(): void {
  isEditingSignature.value = false;
}

async function saveSignature(): Promise<void> {
  isSavingSignature.value = true;
  
  try {
    await salesUserStore.updateFooterSignature(signatureForm.value);
    isEditingSignature.value = false;
  } catch (error) {
    console.error('[SettingsView] Save signature error:', error);
  } finally {
    isSavingSignature.value = false;
  }
}

async function handleSignOut(): Promise<void> {
  try {
    await signOut();
    router.replace('/');
  } catch (error) {
    console.error('[SettingsView] Sign out error:', error);
  }
}
</script>


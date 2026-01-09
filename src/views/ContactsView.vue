<template>
  <PageLayout title="Contacts">
    <template #header-actions>
      <span class="text-sm text-gray-500">{{ myContactsCount }} added</span>
    </template>
    <template #tabs>
      <button
        @click="activeTab = 'mine'"
        :class="[
          'flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors',
          activeTab === 'mine'
            ? 'bg-white text-jello-600 shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        ]"
      >
        My Contacts
      </button>
      <button
        @click="activeTab = 'search'"
        :class="[
          'flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors',
          activeTab === 'search'
            ? 'bg-white text-jello-600 shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        ]"
      >
        Search All
      </button>
    </template>
      <!-- My Contacts Tab -->
      <div v-if="activeTab === 'mine'">
        <!-- Loading -->
        <div v-if="isLoading" class="flex justify-center py-8">
          <UiLoading size="lg" theme="primary" />
        </div>

        <!-- Error state -->
        <div v-else-if="contactsStore.error" class="text-center py-16">
          <div class="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <ExclamationCircleIcon class="h-8 w-8 text-red-400" />
          </div>
          <h2 class="text-lg font-semibold text-gray-900 mb-2">Failed to load contacts</h2>
          <p class="text-gray-600 text-sm max-w-xs mx-auto mb-4">
            {{ contactsStore.error }}
          </p>
          <UiButton
            label="Try Again"
            theme="primary"
            expanded
            @button-click="contactsStore.loadMyContacts()"
          />
        </div>

        <!-- Empty state -->
        <div v-else-if="myContacts.length === 0" class="text-center py-16">
          <div class="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <UserGroupIcon class="h-8 w-8 text-gray-400" />
          </div>
          <h2 class="text-lg font-semibold text-gray-900 mb-2">No contacts yet</h2>
          <p class="text-gray-600 text-sm max-w-xs mx-auto mb-4">
            Start researching organizations in your daily pack to add contacts.
          </p>
          <UiButton
            label="Go to Pack"
            theme="primary"
            expanded
            @button-click="$router.push('/pack')"
          />
        </div>

        <!-- Contacts list -->
        <div v-else class="space-y-3">
          <ContactCard
            v-for="contact in myContacts"
            :key="contact.id"
            :contact="contact"
            :show-source="true"
            :show-delete="true"
            :show-send-email="contactsStore.canSendEmailToContact(contact)"
            @edit="openEditModal(contact)"
            @view="viewContactDetails(contact)"
            @delete="confirmDeleteContact(contact)"
            @send-email="openEmailComposer(contact)"
          />
        </div>
      </div>

      <!-- Search All Tab -->
      <div v-else-if="activeTab === 'search'">
        <!-- Search input -->
        <div class="relative mb-4">
          <MagnifyingGlassIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Filter contacts by name, org, or university..."
            class="w-full pl-10 pr-4 py-3 rounded-xl border-gray-200 bg-white focus:border-jello-500 focus:ring-jello-500"
            @input="debouncedSearch"
          />
        </div>

        <!-- Loading -->
        <div v-if="isSearching || isLoadingAll" class="flex justify-center py-8">
          <UiLoading size="lg" theme="primary" />
        </div>

        <!-- Contacts list (filtered or all) -->
        <div v-else-if="displayedAllContacts.length > 0" class="space-y-3">
          <ContactCard
            v-for="contact in displayedAllContacts"
            :key="contact.id"
            :contact="contact"
            :show-source="true"
            :show-delete="true"
            :show-send-email="contactsStore.canSendEmailToContact(contact)"
            @edit="openEditModal(contact)"
            @view="viewContactDetails(contact)"
            @delete="confirmDeleteContact(contact)"
            @send-email="openEmailComposer(contact)"
          />
        </div>

        <!-- Empty state -->
        <div v-else-if="!isLoadingAll" class="text-center py-12">
          <div class="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <UserGroupIcon class="h-8 w-8 text-gray-400" />
          </div>
          <p class="text-gray-500 text-sm">
            {{ searchQuery ? `No contacts found for "${searchQuery}"` : 'No contacts have been added yet' }}
          </p>
        </div>
      </div>

    <!-- Delete Confirmation Modal -->
    <Teleport to="body">
      <div v-if="showDeleteModal" class="fixed inset-0 z-50 overflow-y-auto">
        <div class="min-h-screen px-4 text-center">
          <div class="fixed inset-0 bg-black/50" @click="closeDeleteModal" />
          
          <div class="inline-block w-full max-w-sm my-8 text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl relative">
            <div class="p-6">
              <div class="flex items-center gap-3 mb-4">
                <div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <TrashIcon class="h-5 w-5 text-red-600" />
                </div>
                <h3 class="text-lg font-semibold text-gray-900">Delete Contact</h3>
              </div>
              
              <p class="text-gray-600 text-sm mb-6">
                Are you sure you want to delete <strong>{{ deletingContact?.name }}</strong>? 
                This will remove the contact from the organization's records.
              </p>
              
              <div class="flex gap-3">
                <UiButton
                  label="Delete"
                  theme="danger"
                  :loading="isDeleting"
                  expanded
                  @button-click="handleDeleteContact"
                />
                <UiButton
                  label="Cancel"
                  theme="light"
                  @button-click="closeDeleteModal"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Edit Modal -->
    <Teleport to="body">
      <div v-if="showEditModal" class="fixed inset-0 z-50 overflow-y-auto">
        <div class="min-h-screen px-4 text-center">
          <div class="fixed inset-0 bg-black/50" @click="closeEditModal" />
          
          <div class="inline-block w-full max-w-md my-8 text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl relative">
            <div class="p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">
                {{ editingContact?.id ? 'Edit Contact' : 'Add Contact' }}
              </h3>
              
              <form @submit.prevent="handleSaveContact" class="space-y-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input
                    v-model="editForm.name"
                    type="text"
                    required
                    class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
                  />
                </div>
                
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input
                    v-model="editForm.email"
                    type="email"
                    required
                    class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
                  />
                </div>
                
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Title</label>
                  <input
                    v-model="editForm.title"
                    type="text"
                    placeholder="President, Advisor, etc."
                    class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
                  />
                </div>
                
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    v-model="editForm.phone"
                    type="tel"
                    class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
                  />
                </div>
                
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">Research Quality</label>
                  <div class="flex items-center gap-1">
                    <button
                      v-for="star in ([1, 2, 3, 4, 5] as const)"
                      :key="star"
                      type="button"
                      @click="editForm.researchQuality = star"
                      class="p-1"
                    >
                      <StarIcon 
                        class="h-6 w-6"
                        :class="star <= (editForm.researchQuality || 0) ? 'text-yellow-400' : 'text-gray-300'"
                      />
                    </button>
                  </div>
                </div>
                
                <div class="flex gap-3 pt-4">
                  <UiButton
                    label="Save Changes"
                    theme="primary"
                    type="submit"
                    :loading="isSaving"
                    expanded
                  />
                  <UiButton
                    label="Cancel"
                    theme="light"
                    type="button"
                    @button-click="closeEditModal"
                  />
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Email Composer Modal -->
    <Teleport to="body">
      <div v-if="showEmailComposer && emailingContact" class="fixed inset-0 z-50 overflow-y-auto">
        <div class="min-h-screen px-4 text-center">
          <div class="fixed inset-0 bg-black/50" @click="closeEmailComposer" />
          
          <div class="inline-block w-full max-w-lg my-8 text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl relative">
            <!-- Back button -->
            <div class="p-4 border-b border-gray-200">
              <button 
                @click="closeEmailComposer"
                class="flex items-center text-gray-600 hover:text-gray-900 text-sm"
              >
                <ChevronLeftIcon class="h-5 w-5 mr-1" />
                Back to Contacts
              </button>
            </div>
            
            <EmailComposer
              :sales-target="getSalesTargetFromContact(emailingContact)"
              :contact-email="emailingContact.email"
              :contact-name="emailingContact.name"
              :is-sending="isSendingEmail"
              @send="handleSendEmailToContact"
              @cancel="closeEmailComposer"
            />
          </div>
        </div>
      </div>
    </Teleport>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { UserGroupIcon, MagnifyingGlassIcon, ExclamationCircleIcon, TrashIcon, ChevronLeftIcon } from '@heroicons/vue/24/outline';
import { StarIcon } from '@heroicons/vue/24/solid';
import { useContactsStore } from '@/store/contacts.store';
import { useApplicationStore } from '@/store/application.store';
import { useSalesUserStore } from '@/store/salesUser.store';
import { useFunctionsStore } from '@/store/functions.store';
import UiButton from '@/components/ui/UiButton.vue';
import UiLoading from '@/components/ui/UiLoading.vue';
import PageLayout from '@/components/layout/PageLayout.vue';
import ContactCard from '@/components/contacts/ContactCard.vue';
import EmailComposer from '@/components/compose/EmailComposer.vue';
import type { InstitutionContact } from '@/services/institution-contacts.service';
import type { SalesTarget } from '@/types';
import { POINTS } from '@/types';

const router = useRouter();
const contactsStore = useContactsStore();
const applicationStore = useApplicationStore();
const salesUserStore = useSalesUserStore();
const functionsStore = useFunctionsStore();

// State
const activeTab = ref<'mine' | 'search'>('mine');
const showEmailComposer = ref(false);
const emailingContact = ref<any>(null);
const isSendingEmail = ref(false);
const searchQuery = ref('');
const allContacts = ref<InstitutionContact[]>([]);
const isSearching = ref(false);
const isLoadingAll = ref(false);
const showEditModal = ref(false);
const showDeleteModal = ref(false);
const editingContact = ref<InstitutionContact | null>(null);
const deletingContact = ref<InstitutionContact | null>(null);
const isSaving = ref(false);
const isDeleting = ref(false);
const editForm = ref<{
  name: string;
  email: string;
  title: string;
  phone: string;
  researchQuality: 1 | 2 | 3 | 4 | 5;
}>({
  name: '',
  email: '',
  title: '',
  phone: '',
  researchQuality: 3
});

// Computed
const isLoading = computed(() => contactsStore.isLoading);
const myContacts = computed(() => contactsStore.myContacts);
const myContactsCount = computed(() => contactsStore.myContactsCount);

// Filtered contacts for "Search All" tab
const displayedAllContacts = computed(() => {
  if (!searchQuery.value.trim()) {
    return allContacts.value;
  }
  
  const query = searchQuery.value.toLowerCase();
  return allContacts.value.filter(c => 
    c.name?.toLowerCase().includes(query) ||
    c.email?.toLowerCase().includes(query) ||
    (c as any)._organizationName?.toLowerCase().includes(query) ||
    (c as any)._institutionName?.toLowerCase().includes(query)
  );
});

// Debounce search - now just triggers re-filter via computed
let searchTimeout: ReturnType<typeof setTimeout>;
function debouncedSearch(): void {
  // The displayedAllContacts computed will automatically filter
  // when searchQuery changes. No need to do anything special here.
  // We can optionally clear and re-filter for UX feedback.
}

function openEditModal(contact: InstitutionContact): void {
  editingContact.value = contact;
  editForm.value = {
    name: contact.name || '',
    email: contact.email || '',
    title: contact.title || '',
    phone: contact.phone || '',
    researchQuality: (contact.researchQuality as 1 | 2 | 3 | 4 | 5) || 3
  };
  showEditModal.value = true;
}

function closeEditModal(): void {
  showEditModal.value = false;
  editingContact.value = null;
}

async function handleSaveContact(): Promise<void> {
  if (!editingContact.value) return;

  isSaving.value = true;
  
  try {
    const { organizationId, institutionId, id, email } = editingContact.value;
    // Get outreach ID if available (for updating sales_outreach record)
    const outreachId = (editingContact.value as any)._outreachId;
    // Get original email for lookup (the email BEFORE editing, not from the form)
    const originalEmail = email;
    
    if (organizationId && institutionId && id) {
      await contactsStore.updateContact(
        organizationId,
        institutionId,
        id,
        editForm.value,
        outreachId,
        originalEmail
      );
      
      applicationStore.success('Contact Updated', 'Contact information has been updated.');
    }
    
    closeEditModal();
    // No need to reload - local state is already updated
  } catch (err) {
    applicationStore.error('Update Failed', 'Failed to update contact. Please try again.');
  } finally {
    isSaving.value = false;
  }
}

function viewContactDetails(contact: InstitutionContact): void {
  contactsStore.setCurrentContact(contact);
  // Could navigate to detail view or show modal
}

// Delete functionality
function confirmDeleteContact(contact: InstitutionContact): void {
  deletingContact.value = contact;
  showDeleteModal.value = true;
}

function closeDeleteModal(): void {
  showDeleteModal.value = false;
  deletingContact.value = null;
}

async function handleDeleteContact(): Promise<void> {
  if (!deletingContact.value) return;

  isDeleting.value = true;
  
  try {
    const { organizationId, institutionId, id, email, name } = deletingContact.value;
    
    if (organizationId && institutionId && id) {
      // Pass email and name to help find the actual contact if id is from outreach
      await contactsStore.deleteContact(organizationId, institutionId, id, email, name);
      applicationStore.success('Contact Deleted', 'The contact has been removed.');
      
      // Also remove from local allContacts
      allContacts.value = allContacts.value.filter(c => c.id !== id);
    }
    
    closeDeleteModal();
    // Reload my contacts
    await contactsStore.loadMyContacts();
  } catch (err) {
    applicationStore.error('Delete Failed', 'Failed to delete contact. Please try again.');
  } finally {
    isDeleting.value = false;
  }
}

// Email functionality for existing contacts
function openEmailComposer(contact: any): void {
  emailingContact.value = contact;
  showEmailComposer.value = true;
}

function closeEmailComposer(): void {
  showEmailComposer.value = false;
  emailingContact.value = null;
}

// Build a minimal SalesTarget object from contact metadata for the EmailComposer
function getSalesTargetFromContact(contact: any): SalesTarget {
  return {
    id: `${contact.organizationId}_${contact.institutionId}`,
    organizationId: contact.organizationId || '',
    institutionId: contact.institutionId || '',
    name: contact._targetName || `${contact._organizationName} - ${contact._institutionName}`,
    organizationName: contact._organizationName || 'Unknown Organization',
    institutionName: contact._institutionName || 'Unknown Institution',
    type: 'collegiate', // Default
    targetType: 'greek_chapter', // Default
    tags: [],
    locationType: 'university',
    hasContacts: true,
    hasEmail: true,
    primaryContactName: contact.name,
    primaryContactEmail: contact.email,
  };
}

async function handleSendEmailToContact(emailData: any): Promise<void> {
  if (!emailingContact.value) return;
  
  isSendingEmail.value = true;
  const contact = emailingContact.value;
  
  try {
    // Send the email via cloud function
    await functionsStore.callFunction({
      function_name: 'mailOnCallSendOutboundEmail',
      function_payload: {
        action: 'prospecting',
        to: contact.email,
        subject: emailData.emailSubject,
        message: emailData.emailContent,
        html: emailData.emailContent,
        uid: salesUserStore.salesUser?.uid,
        senderName: salesUserStore.salesUser?.displayName?.split(' ')[0] || 'Sales Team',
        senderTitle: salesUserStore.footerSignature?.title || 'Sales @ Shirly',
        senderPhone: salesUserStore.footerSignature?.phone,
        calendlyLink: salesUserStore.footerSignature?.calendlyLink,
        prospectEmail: contact.email,
        prospectName: contact.name,
        salesOutreachId: contact._outreachId,
        organizationId: contact.organizationId,
        institutionId: contact.institutionId,
        organizationName: contact._organizationName,
        institutionName: contact._institutionName,
        domain: 'shir.ly'
      }
    });
    
    // Only award points if this was a researched contact (not already emailed)
    if (contact._outreachStatus === 'researched') {
      // Mark the outreach as emailed
      await contactsStore.markContactAsEmailed(contact._outreachId);
      
      // Award EMAIL_SENT points
      await salesUserStore.addPoints(POINTS.EMAIL_SENT);
      await salesUserStore.incrementEmailsSent();
      
      // Update streak
      await salesUserStore.updateStreak();
    }
    
    applicationStore.success(
      'Email Sent!',
      `Your email to ${contact.name} has been sent. +${POINTS.EMAIL_SENT} points!`
    );
    
    closeEmailComposer();
    
    // Reload contacts to update the status
    await contactsStore.loadMyContacts();
  } catch (err: any) {
    console.error('[ContactsView] Send email error:', err);
    applicationStore.error(
      'Email Failed',
      err.message || 'Failed to send email. Please try again.'
    );
  } finally {
    isSendingEmail.value = false;
  }
}

// Load all contacts for the "Search All" tab
async function loadAllContacts(): Promise<void> {
  isLoadingAll.value = true;
  
  try {
    // First, use my contacts as the base
    allContacts.value = [...myContacts.value];
    
    // Try to load more from Algolia if available
    try {
      const { algoliaSalesService } = await import('@/services/algolia-sales.service');
      algoliaSalesService.initialize();
      
      // Search with empty query to get all
      const result = await algoliaSalesService.searchContacts({ hitsPerPage: 100 });
      
      if (result.hits.length > 0) {
        // Merge with existing, avoiding duplicates
        const existingIds = new Set(allContacts.value.map(c => c.id));
        const newContacts = result.hits
          .filter(c => !existingIds.has(c.id))
          .map(c => ({
            ...c,
            _organizationName: c.organizationName,
            _institutionName: c.institutionName,
          }));
        
        allContacts.value = [...allContacts.value, ...newContacts];
      }
    } catch (algoliaErr) {
      console.warn('[ContactsView] Algolia load failed, using local contacts only:', algoliaErr);
    }
    
    console.debug('[ContactsView] Loaded', allContacts.value.length, 'total contacts');
  } finally {
    isLoadingAll.value = false;
  }
}

// Watch for tab changes
watch(activeTab, async (newTab) => {
  if (newTab === 'search' && allContacts.value.length === 0) {
    await loadAllContacts();
  }
});

// Lifecycle
onMounted(async () => {
  await contactsStore.loadMyContacts();
});
</script>


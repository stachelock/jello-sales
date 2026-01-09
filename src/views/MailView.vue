<template>
  <PageLayout title="Mail">
    <template #header-actions>
      <span v-if="unreadCount > 0 && activeTab !== 'templates'" class="text-sm text-jello-600 font-medium">
        {{ unreadCount }} unread
      </span>
    </template>
    <template #tabs>
      <button
        @click="setActiveTab('my')"
        :class="[
          'flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors',
          activeTab === 'my'
            ? 'bg-white text-jello-600 shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        ]"
      >
        My Mail
      </button>
      <button
        @click="setActiveTab('team')"
        :class="[
          'flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors',
          activeTab === 'team'
            ? 'bg-white text-jello-600 shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        ]"
      >
        Team Mail
      </button>
      <button
        @click="setActiveTab('templates')"
        :class="[
          'flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors',
          activeTab === 'templates'
            ? 'bg-white text-jello-600 shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        ]"
      >
        Templates
      </button>
    </template>

    <!-- Templates Tab Content -->
    <template v-if="activeTab === 'templates'">
      <!-- Templates Loading -->
      <div v-if="templatesStore.isLoading" class="flex justify-center py-8">
        <UiLoading size="lg" theme="primary" />
      </div>

      <div v-else class="space-y-6">
        <!-- Create new template button -->
        <div class="flex justify-end">
          <UiButton
            label="New Template"
            theme="primary"
            size="sm"
            :icon="PlusIcon"
            @button-click="showTemplateModal = true"
          />
        </div>

        <!-- Starred Templates Section -->
        <div v-if="starredTemplates.length > 0">
          <h3 class="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <StarIconSolid class="h-4 w-4 text-amber-500" />
            Starred Templates
          </h3>
          <div class="space-y-3">
            <TemplateCard
              v-for="template in starredTemplates"
              :key="template.id"
              :template="template"
              :is-starred="true"
              @edit="editTemplate"
              @delete="confirmDeleteTemplate"
              @toggle-star="templatesStore.toggleStar"
            />
          </div>
        </div>

        <!-- My Templates Section -->
        <div v-if="myTemplates.length > 0">
          <h3 class="text-sm font-semibold text-gray-700 mb-3">My Templates</h3>
          <div class="space-y-3">
            <TemplateCard
              v-for="template in myTemplates"
              :key="template.id"
              :template="template"
              :is-starred="templatesStore.isStarredByCurrentUser(template)"
              @edit="editTemplate"
              @delete="confirmDeleteTemplate"
              @toggle-star="templatesStore.toggleStar"
            />
          </div>
        </div>

        <!-- Team Templates Section -->
        <div>
          <h3 class="text-sm font-semibold text-gray-700 mb-3">Team Templates</h3>
          <div v-if="unstarredGlobalTemplates.length === 0" class="text-center py-8">
            <DocumentTextIcon class="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p class="text-gray-500">No team templates yet</p>
          </div>
          <div v-else class="space-y-3">
            <TemplateCard
              v-for="template in unstarredGlobalTemplates"
              :key="template.id"
              :template="template"
              :is-starred="templatesStore.isStarredByCurrentUser(template)"
              @edit="editTemplate"
              @delete="confirmDeleteTemplate"
              @toggle-star="templatesStore.toggleStar"
            />
          </div>
        </div>
      </div>
    </template>

    <!-- Mail Tab Content -->
    <template v-else>
      <!-- Loading -->
      <div v-if="isLoading" class="flex justify-center py-8">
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
        <UiButton
          label="Try Again"
          theme="primary"
          expanded
          @button-click="mailStore.loadThreads()"
        />
      </div>

      <!-- Empty state -->
      <div v-else-if="displayThreads.length === 0" class="text-center py-16">
        <div class="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
          <EnvelopeIcon class="h-8 w-8 text-gray-400" />
        </div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2">
          {{ viewMode === 'my' ? 'No messages yet' : 'No team messages' }}
        </h2>
        <p class="text-gray-600 text-sm max-w-xs mx-auto mb-4">
          {{ viewMode === 'my' 
            ? 'Send your first prospecting email from the Pack view to see it here.'
            : 'No team members have sent messages yet.'
          }}
        </p>
        <UiButton
          v-if="viewMode === 'my'"
          label="Go to Pack"
          theme="primary"
          expanded
          @button-click="$router.push('/pack')"
        />
      </div>

      <!-- Thread list -->
      <div v-else class="space-y-3">
        <MailThreadCard
          v-for="thread in displayThreads"
          :key="thread.threadId"
          :thread="thread"
          :show-owner="viewMode === 'team'"
          @click="openThread(thread.threadId)"
        />
      </div>
    </template>

    <!-- Template Create/Edit Modal -->
    <Teleport to="body">
      <div 
        v-if="showTemplateModal"
        class="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center"
        @click.self="closeTemplateModal"
      >
        <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
          <div class="p-4 border-b border-gray-200">
            <h2 class="text-lg font-semibold text-gray-900">
              {{ editingTemplate ? 'Edit Template' : 'New Template' }}
            </h2>
          </div>
          
          <form @submit.prevent="saveTemplate" class="p-4 space-y-4">
            <!-- Name -->
            <div>
              <label for="templateName" class="block text-sm font-medium text-gray-700 mb-1">
                Template Name
              </label>
              <input
                id="templateName"
                v-model="templateForm.name"
                type="text"
                required
                placeholder="e.g., Introduction Email"
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
            </div>
            
            <!-- Category -->
            <div>
              <label for="templateCategory" class="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                id="templateCategory"
                v-model="templateForm.category"
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              >
                <option value="general">General</option>
                <option value="sorority">Sorority</option>
                <option value="fraternity">Fraternity</option>
                <option value="civic">Civic</option>
                <option value="sports">Sports</option>
                <option value="professional">Professional</option>
                <option value="follow-up">Follow-up</option>
              </select>
            </div>

            <!-- Personal/Team toggle -->
            <div class="flex items-center gap-3">
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  v-model="templateForm.isPersonal"
                  class="rounded border-gray-300 text-jello-600 focus:ring-jello-500"
                />
                <span class="text-sm text-gray-700">Personal template (only visible to me)</span>
              </label>
            </div>
            
            <!-- Subject -->
            <div>
              <label for="templateSubject" class="block text-sm font-medium text-gray-700 mb-1">
                Subject Line
              </label>
              <input
                id="templateSubject"
                v-model="templateForm.subject"
                type="text"
                required
                placeholder="Use {{variables}} for personalization"
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
            </div>
            
            <!-- Body -->
            <div>
              <label for="templateBody" class="block text-sm font-medium text-gray-700 mb-1">
                Email Body
              </label>
              <textarea
                id="templateBody"
                v-model="templateForm.body"
                rows="8"
                required
                placeholder="Write your template..."
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
              <p class="text-xs text-gray-500 mt-1" v-pre>
                Variables: <code class="bg-gray-100 px-1 rounded">{{organizationName}}</code>, <code class="bg-gray-100 px-1 rounded">{{contactName}}</code>, <code class="bg-gray-100 px-1 rounded">{{contactFirstName}}</code>, <code class="bg-gray-100 px-1 rounded">{{yourName}}</code>, <code class="bg-gray-100 px-1 rounded">{{yourTitle}}</code>
              </p>
            </div>
            
            <!-- Actions -->
            <div class="flex gap-3 pt-2">
              <UiButton
                :label="editingTemplate ? 'Save Changes' : 'Create Template'"
                theme="primary"
                type="submit"
                :loading="isSavingTemplate"
                expanded
              />
              <UiButton
                label="Cancel"
                theme="light"
                type="button"
                @button-click="closeTemplateModal"
              />
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { 
  EnvelopeIcon, 
  ExclamationCircleIcon, 
  PlusIcon,
  DocumentTextIcon
} from '@heroicons/vue/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/vue/24/solid';
import { useMailStore } from '@/store/mail.store';
import { useTemplatesStore } from '@/store/templates.store';
import UiButton from '@/components/ui/UiButton.vue';
import UiLoading from '@/components/ui/UiLoading.vue';
import PageLayout from '@/components/layout/PageLayout.vue';
import MailThreadCard from '@/components/mail/MailThreadCard.vue';
import TemplateCard from '@/components/mail/TemplateCard.vue';
import type { SalesTemplate, TemplateCategory } from '@/types';

type TabType = 'my' | 'team' | 'templates';

const router = useRouter();
const mailStore = useMailStore();
const templatesStore = useTemplatesStore();

// State
const activeTab = ref<TabType>('my');
const showTemplateModal = ref(false);
const isSavingTemplate = ref(false);
const editingTemplate = ref<SalesTemplate | null>(null);
const templateForm = ref({
  name: '',
  subject: '',
  body: '',
  category: 'general' as TemplateCategory,
  isPersonal: false
});

// Computed
const isLoading = computed(() => mailStore.isLoading);
const viewMode = computed(() => mailStore.viewMode);
const displayThreads = computed(() => mailStore.displayThreads);
const unreadCount = computed(() => mailStore.unreadCount);

// Template computed
const starredTemplates = computed(() => templatesStore.starredTemplates);
const myTemplates = computed(() => {
  // Filter out templates that are already in starred
  const starredIds = new Set(starredTemplates.value.map(t => t.id));
  return templatesStore.myTemplates.filter(t => !starredIds.has(t.id));
});
const unstarredGlobalTemplates = computed(() => {
  // Filter out templates that are starred or in myTemplates
  const starredIds = new Set(starredTemplates.value.map(t => t.id));
  return templatesStore.globalTemplates.filter(t => !starredIds.has(t.id));
});

// Actions
function setActiveTab(tab: TabType): void {
  activeTab.value = tab;
  if (tab === 'my' || tab === 'team') {
    mailStore.setViewMode(tab);
  }
  if (tab === 'templates') {
    templatesStore.loadTemplates();
  }
}

function openThread(threadId: string): void {
  router.push(`/mail/${threadId}`);
}

function editTemplate(template: SalesTemplate): void {
  editingTemplate.value = template;
  templateForm.value = {
    name: template.name,
    subject: template.subject,
    body: template.body,
    category: template.category,
    isPersonal: !template.isGlobal
  };
  showTemplateModal.value = true;
}

function closeTemplateModal(): void {
  showTemplateModal.value = false;
  editingTemplate.value = null;
  templateForm.value = {
    name: '',
    subject: '',
    body: '',
    category: 'general',
    isPersonal: false
  };
}

async function saveTemplate(): Promise<void> {
  isSavingTemplate.value = true;
  
  try {
    if (editingTemplate.value) {
      await templatesStore.updateTemplate(editingTemplate.value.id, {
        name: templateForm.value.name,
        subject: templateForm.value.subject,
        body: templateForm.value.body,
        category: templateForm.value.category,
        isGlobal: !templateForm.value.isPersonal
      });
    } else {
      await templatesStore.createTemplate({
        name: templateForm.value.name,
        subject: templateForm.value.subject,
        body: templateForm.value.body,
        category: templateForm.value.category,
        isAiGenerated: false,
        isGlobal: !templateForm.value.isPersonal,
        createdBy: ''
      }, templateForm.value.isPersonal);
    }
    closeTemplateModal();
  } catch (error) {
    console.error('[MailView] Save template error:', error);
  } finally {
    isSavingTemplate.value = false;
  }
}

function confirmDeleteTemplate(template: SalesTemplate): void {
  if (confirm(`Delete "${template.name}"?`)) {
    templatesStore.deleteTemplate(template.id);
  }
}

// Lifecycle
onMounted(() => {
  mailStore.loadThreads();
});

onUnmounted(() => {
  mailStore.cleanup();
});
</script>


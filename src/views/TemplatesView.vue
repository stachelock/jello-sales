<template>
  <div class="min-h-screen bg-jello-50 pb-20">
    <!-- Header -->
    <header class="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div class="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
        <h1 class="text-xl font-bold text-gray-900">Email Templates</h1>
        <UiButton
          label="New"
          theme="primary"
          size="sm"
          :icon="PlusIcon"
          @button-click="openCreateModal"
        />
      </div>
    </header>

    <!-- Main content -->
    <main class="max-w-lg mx-auto px-4 py-4 space-y-4">
      <!-- Loading -->
      <div v-if="isLoading" class="flex justify-center py-8">
        <UiLoading size="lg" theme="primary" />
      </div>

      <!-- Templates list -->
      <template v-else>
        <div v-if="templates.length === 0" class="text-center py-8">
          <DocumentTextIcon class="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p class="text-gray-500">No templates yet</p>
          <p class="text-sm text-gray-400 mt-1">Create your first email template</p>
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="template in templates"
            :key="template.id"
            class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
          >
            <div class="p-4">
              <div class="flex items-start justify-between gap-3">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2">
                    <h3 class="font-medium text-gray-900">{{ template.name }}</h3>
                    <span 
                      v-if="!template.isGlobal"
                      class="inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-medium bg-jello-100 text-jello-700"
                    >
                      Personal
                    </span>
                  </div>
                  <p class="text-sm text-gray-500 mt-0.5 truncate">{{ template.subject }}</p>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    @click.stop="templatesStore.toggleStar(template.id)"
                    class="p-1.5 rounded-lg transition-colors"
                    :class="templatesStore.isStarredByCurrentUser(template) ? 'text-amber-500 hover:bg-amber-50' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'"
                    :title="templatesStore.isStarredByCurrentUser(template) ? 'Unstar template' : 'Star template'"
                  >
                    <StarIconSolid v-if="templatesStore.isStarredByCurrentUser(template)" class="h-5 w-5" />
                    <StarIconOutline v-else class="h-5 w-5" />
                  </button>
                  <span 
                    class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize"
                    :class="getCategoryClasses(template.category)"
                  >
                    {{ template.category }}
                  </span>
                </div>
              </div>
              
              <p class="text-sm text-gray-600 mt-2 line-clamp-2">
                {{ truncateBody(template.body) }}
              </p>
              
              <div class="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                <span class="text-xs text-gray-400">
                  Used {{ template.usageCount }} times
                </span>
                <div class="flex gap-2">
                  <button
                    @click="editTemplate(template)"
                    class="text-sm text-jello-600 hover:text-jello-700"
                  >
                    Edit
                  </button>
                  <button
                    @click="confirmDelete(template)"
                    class="text-sm text-red-600 hover:text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </main>

    <!-- Create/Edit Modal -->
    <Teleport to="body">
      <div 
        v-if="showModal"
        class="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center"
        @click.self="closeModal"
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
                v-model="form.name"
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
                v-model="form.category"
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
                  v-model="form.isPersonal"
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
                v-model="form.subject"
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
                v-model="form.body"
                rows="8"
                required
                placeholder="Write your template..."
                class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
              />
              <p class="text-xs text-gray-500 mt-1" v-pre>
                Available variables: <code class="bg-gray-100 px-1 rounded">{{organizationName}}</code>, <code class="bg-gray-100 px-1 rounded">{{contactName}}</code>, <code class="bg-gray-100 px-1 rounded">{{contactFirstName}}</code>, <code class="bg-gray-100 px-1 rounded">{{yourName}}</code>, <code class="bg-gray-100 px-1 rounded">{{yourTitle}}</code>, <code class="bg-gray-100 px-1 rounded">{{yourEmail}}</code>, <code class="bg-gray-100 px-1 rounded">{{yourPhone}}</code>
              </p>
            </div>
            
            <!-- Actions -->
            <div class="flex gap-3 pt-2">
              <UiButton
                :label="editingTemplate ? 'Save Changes' : 'Create Template'"
                theme="primary"
                type="submit"
                :loading="isSaving"
                expanded
              />
              <UiButton
                label="Cancel"
                theme="light"
                type="button"
                @button-click="closeModal"
              />
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Bottom navigation -->
    <BottomNav />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { PlusIcon, DocumentTextIcon, StarIcon as StarIconOutline } from '@heroicons/vue/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/vue/24/solid';
import { useTemplatesStore } from '@/store/templates.store';
import UiButton from '@/components/ui/UiButton.vue';
import UiLoading from '@/components/ui/UiLoading.vue';
import BottomNav from '@/components/layout/BottomNav.vue';
import type { SalesTemplate, TemplateCategory } from '@/types';

const templatesStore = useTemplatesStore();

// State
const showModal = ref(false);
const isSaving = ref(false);
const editingTemplate = ref<SalesTemplate | null>(null);
const form = ref({
  name: '',
  subject: '',
  body: '',
  category: 'general' as TemplateCategory,
  isPersonal: false
});

// Computed
const isLoading = computed(() => templatesStore.isLoading);
const templates = computed(() => templatesStore.sortedForComposer);

// Lifecycle
onMounted(async () => {
  await templatesStore.loadTemplates();
});

// Methods
function getCategoryClasses(category: TemplateCategory): string {
  const classes: Record<TemplateCategory, string> = {
    'general': 'bg-gray-100 text-gray-700',
    'sorority': 'bg-pink-100 text-pink-700',
    'fraternity': 'bg-blue-100 text-blue-700',
    'civic': 'bg-green-100 text-green-700',
    'sports': 'bg-orange-100 text-orange-700',
    'professional': 'bg-purple-100 text-purple-700',
    'follow-up': 'bg-yellow-100 text-yellow-700'
  };
  return classes[category] || classes.general;
}

function truncateBody(body: string): string {
  const lines = body.split('\n').filter(l => l.trim());
  const firstLine = lines[0] || '';
  return firstLine.length > 100 ? firstLine.substring(0, 100) + '...' : firstLine;
}

function openCreateModal(): void {
  editingTemplate.value = null;
  form.value = {
    name: '',
    subject: '',
    body: '',
    category: 'general',
    isPersonal: false
  };
  showModal.value = true;
}

function editTemplate(template: SalesTemplate): void {
  editingTemplate.value = template;
  form.value = {
    name: template.name,
    subject: template.subject,
    body: template.body,
    category: template.category,
    isPersonal: !template.isGlobal
  };
  showModal.value = true;
}

function closeModal(): void {
  showModal.value = false;
  editingTemplate.value = null;
}

async function saveTemplate(): Promise<void> {
  isSaving.value = true;
  
  try {
    if (editingTemplate.value) {
      await templatesStore.updateTemplate(editingTemplate.value.id, {
        name: form.value.name,
        subject: form.value.subject,
        body: form.value.body,
        category: form.value.category,
        isGlobal: !form.value.isPersonal
      });
    } else {
      await templatesStore.createTemplate({
        name: form.value.name,
        subject: form.value.subject,
        body: form.value.body,
        category: form.value.category,
        isAiGenerated: false,
        isGlobal: !form.value.isPersonal,
        createdBy: ''
      }, form.value.isPersonal);
    }
    closeModal();
  } catch (error) {
    console.error('[TemplatesView] Save error:', error);
  } finally {
    isSaving.value = false;
  }
}

function confirmDelete(template: SalesTemplate): void {
  if (confirm(`Delete "${template.name}"?`)) {
    templatesStore.deleteTemplate(template.id);
  }
}
</script>

<style scoped>
.text-2xs {
  font-size: 0.625rem;
  line-height: 0.875rem;
}
</style>


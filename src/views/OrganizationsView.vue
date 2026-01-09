<template>
  <PageLayout title="Organizations">
    <template #header-actions>
      <span class="text-sm text-gray-500">{{ totalResults.toLocaleString() }} total</span>
    </template>
    <template #toolbar>
      <!-- Search -->
      <div class="relative">
        <MagnifyingGlassIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          v-model="localSearchQuery"
          type="text"
          placeholder="Search organizations..."
          class="w-full pl-10 pr-10 py-3 rounded-xl border-gray-200 bg-gray-50 focus:border-jello-500 focus:ring-jello-500 focus:bg-white transition-colors"
          @input="debouncedSearch"
        />
        <button
          v-if="localSearchQuery"
          @click="clearSearch"
          class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          <XMarkIcon class="h-5 w-5" />
        </button>
      </div>

      <!-- Filters Toggle -->
      <button
        @click="showFilters = !showFilters"
        class="mt-3 flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <AdjustmentsHorizontalIcon class="h-4 w-4" />
        <span>{{ showFilters ? 'Hide Filters' : 'Show Filters' }}</span>
        <span 
          v-if="hasFiltersApplied"
          class="bg-jello-100 text-jello-700 text-xs px-1.5 py-0.5 rounded-full"
        >
          Active
        </span>
      </button>

      <!-- Filters Panel -->
      <Transition
        enter-active-class="transition-all duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-2"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition-all duration-150 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-2"
      >
        <div v-if="showFilters" class="mt-3 p-3 bg-gray-50 rounded-xl space-y-3">
          <!-- Type Filter -->
          <div>
            <label class="block text-xs font-medium text-gray-600 mb-1">Type</label>
            <select
              v-model="organizationsStore.filterType"
              class="w-full text-sm rounded-lg border-gray-200"
              @change="applyFilters"
            >
              <option value="">All Types</option>
              <option v-for="type in organizationTypes" :key="type.value" :value="type.value">
                {{ type.label }}
              </option>
            </select>
          </div>

          <!-- Conference Filter -->
          <div>
            <label class="block text-xs font-medium text-gray-600 mb-1">Conference</label>
            <select
              v-model="organizationsStore.filterConference"
              class="w-full text-sm rounded-lg border-gray-200"
              @change="applyFilters"
            >
              <option value="">All Conferences</option>
              <option v-for="conf in conferences" :key="conf" :value="conf">{{ conf }}</option>
            </select>
          </div>

          <!-- Tags Filter -->
          <div>
            <label class="block text-xs font-medium text-gray-600 mb-1">Tags</label>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="tag in commonTags"
                :key="tag"
                @click="toggleTag(tag)"
                class="px-2.5 py-1 text-xs rounded-full border transition-colors"
                :class="organizationsStore.filterTags.includes(tag)
                  ? 'bg-jello-600 text-white border-jello-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-jello-300'"
              >
                {{ tag }}
              </button>
            </div>
          </div>

          <!-- Clear Filters -->
          <button
            v-if="hasFiltersApplied"
            @click="clearAllFilters"
            class="text-sm text-jello-600 hover:text-jello-700 font-medium"
          >
            Clear all filters
          </button>
        </div>
      </Transition>
    </template>
      <!-- Loading state -->
      <div v-if="isLoading && !displayedOrganizations.length" class="flex justify-center py-12">
        <UiLoading size="lg" theme="primary" />
      </div>

      <!-- Error state -->
      <div v-else-if="error" class="text-center py-16">
        <div class="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
          <ExclamationCircleIcon class="h-8 w-8 text-red-400" />
        </div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2">Failed to load organizations</h2>
        <p class="text-gray-600 text-sm max-w-xs mx-auto mb-4">{{ error }}</p>
        <UiButton
          label="Try Again"
          theme="primary"
          @button-click="loadOrganizations"
        />
      </div>

      <!-- Empty state -->
      <div v-else-if="displayedOrganizations.length === 0" class="text-center py-16">
        <div class="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
          <BuildingOffice2Icon class="h-8 w-8 text-gray-400" />
        </div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2">
          {{ localSearchQuery || hasFiltersApplied ? 'No results found' : 'No organizations yet' }}
        </h2>
        <p class="text-gray-600 text-sm max-w-xs mx-auto mb-4">
          {{ localSearchQuery || hasFiltersApplied 
            ? 'Try adjusting your search or filters' 
            : 'Organizations will appear here as they are added to the database' }}
        </p>
        <UiButton
          v-if="hasFiltersApplied"
          label="Clear Filters"
          theme="light"
          expanded
          @button-click="clearAllFilters"
        />
      </div>

      <!-- Organizations List -->
      <div v-else class="space-y-3">
        <OrganizationListCard
          v-for="org in displayedOrganizations"
          :key="org.id"
          :organization="org"
          @click="openOrganizationDetail(org)"
          @edit="openEditModal(org)"
        />

        <!-- Load More -->
        <div v-if="hasMore" class="py-4 text-center">
          <UiButton
            :label="isLoading ? 'Loading...' : 'Load More'"
            theme="light"
            :loading="isLoading"
            @button-click="loadMore"
          />
        </div>
      </div>

    <!-- Organization Detail Modal -->
    <OrganizationDetailModal
      :open="showDetailModal"
      :sales-target="selectedOrganization"
      @close="closeDetailModal"
      @edit="openEditFromDetail"
    />

    <!-- Organization Edit Modal -->
    <OrganizationEditModal
      :open="showEditModal"
      :sales-target="editingOrganization"
      @close="closeEditModal"
      @saved="handleOrganizationSaved"
    />
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { 
  MagnifyingGlassIcon, 
  XMarkIcon,
  AdjustmentsHorizontalIcon,
  BuildingOffice2Icon,
  ExclamationCircleIcon
} from '@heroicons/vue/24/outline';
import { useOrganizationsStore } from '@/store/organizations.store';
import { useSalesUserStore } from '@/store/salesUser.store';
import { useApplicationStore } from '@/store/application.store';
import UiButton from '@/components/ui/UiButton.vue';
import UiLoading from '@/components/ui/UiLoading.vue';
import PageLayout from '@/components/layout/PageLayout.vue';
import OrganizationEditModal from '@/components/pack/OrganizationEditModal.vue';
import OrganizationListCard from '@/components/organizations/OrganizationListCard.vue';
import OrganizationDetailModal from '@/components/organizations/OrganizationDetailModal.vue';
import type { SalesTarget } from '@/types';
import { POINTS } from '@/types';

const organizationsStore = useOrganizationsStore();
const salesUserStore = useSalesUserStore();
const applicationStore = useApplicationStore();

// Local state
const localSearchQuery = ref('');
const showFilters = ref(false);
const showDetailModal = ref(false);
const showEditModal = ref(false);
const selectedOrganization = ref<SalesTarget | null>(null);
const editingOrganization = ref<SalesTarget | null>(null);

// Computed
const isLoading = computed(() => organizationsStore.isLoading || organizationsStore.isSearching);
const error = computed(() => organizationsStore.error);
const displayedOrganizations = computed(() => organizationsStore.displayedOrganizations);
const hasMore = computed(() => organizationsStore.hasMore);
const hasFiltersApplied = computed(() => organizationsStore.hasFiltersApplied);

// Show count based on context:
// - If searching/filtering, show totalResults from search
// - Otherwise, show total from initial load (or displayed count if unavailable)
const totalResults = computed(() => {
  if (localSearchQuery.value.trim() || hasFiltersApplied.value) {
    return organizationsStore.totalResults;
  }
  // When no filters, show total from initial load
  return organizationsStore.totalResults || displayedOrganizations.value.length;
});

// Constants
const organizationTypes = [
  { value: 'collegiate', label: 'Collegiate' },
  { value: 'civic', label: 'Civic' },
  { value: 'religious', label: 'Religious' },
  { value: 'sports', label: 'Sports' },
  { value: 'professional', label: 'Professional' },
  { value: 'nonprofit', label: 'Nonprofit' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'business', label: 'Business' }
];

const conferences = [
  'SEC',
  'Big Ten',
  'ACC',
  'Pac-12',
  'Big 12',
  'Big East',
  'American Athletic',
  'Mountain West'
];

const commonTags = [
  'sorority',
  'fraternity',
  'panhellenic',
  'ifc',
  'nphc',
  'divine_nine',
  'service',
  'honor_society'
];

// Search debounce
let searchTimeout: ReturnType<typeof setTimeout>;
function debouncedSearch(): void {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    organizationsStore.searchOrganizations(localSearchQuery.value);
  }, 300);
}

function clearSearch(): void {
  localSearchQuery.value = '';
  organizationsStore.searchOrganizations('');
}

function toggleTag(tag: string): void {
  const tags = organizationsStore.filterTags;
  const index = tags.indexOf(tag);
  if (index === -1) {
    tags.push(tag);
  } else {
    tags.splice(index, 1);
  }
  applyFilters();
}

function applyFilters(): void {
  // Make sure to apply filters with the current search query
  organizationsStore.searchOrganizations(localSearchQuery.value);
}

async function clearAllFilters(): Promise<void> {
  organizationsStore.clearFilters();
  localSearchQuery.value = '';
  // Reload organizations after clearing filters
  await organizationsStore.loadOrganizations();
}

function loadOrganizations(): void {
  organizationsStore.loadOrganizations();
}

function loadMore(): void {
  organizationsStore.loadMore();
}

function openOrganizationDetail(org: SalesTarget): void {
  selectedOrganization.value = org;
  showDetailModal.value = true;
}

function closeDetailModal(): void {
  showDetailModal.value = false;
  selectedOrganization.value = null;
}

function openEditFromDetail(): void {
  if (selectedOrganization.value) {
    editingOrganization.value = selectedOrganization.value;
    showDetailModal.value = false;
    showEditModal.value = true;
  }
}

function openEditModal(org: SalesTarget): void {
  editingOrganization.value = org;
  showEditModal.value = true;
}

function closeEditModal(): void {
  showEditModal.value = false;
  editingOrganization.value = null;
}

async function handleOrganizationSaved(): Promise<void> {
  // Award points for updating organization data
  const points = POINTS.ORG_UPDATE_BASE + (POINTS.ORG_UPDATE_PER_FIELD * 2); // Assume 2 fields updated on average
  await salesUserStore.addPoints(points);
  
  applicationStore.success(
    'Organization Updated!',
    `Thanks for improving the data! +${points} points`
  );
  
  // Refresh the list to show updated data
  if (localSearchQuery.value || hasFiltersApplied.value) {
    organizationsStore.applyFilters();
  } else {
    organizationsStore.loadOrganizations();
  }
}

// Lifecycle
onMounted(() => {
  organizationsStore.loadOrganizations();
});
</script>


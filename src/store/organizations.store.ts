/**
 * Organizations Store for jelloSalesLink
 * Manages organization data for browsing, searching, and updating
 * Users earn points for improving organization data accuracy
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { 
  doc, 
  getDoc, 
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import { useAuth } from '@/composables/useAuth';
import { algoliaSalesService } from '@/services/algolia-sales.service';
import type { SalesTarget, OrganizationType } from '@/types';

export interface OrganizationUpdate {
  organizationId: string;
  userId: string;
  fieldsUpdated: string[];
  previousValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  createdAt: Timestamp;
}

export interface OrganizationDetails {
  id: string;
  name: string;
  type?: OrganizationType;
  aliases?: string[];
  approved?: boolean;
  details?: {
    tags?: string[];
    description?: string;
    contacts?: Array<{
      name?: string;
      email?: string;
      phone?: string;
      title?: string;
    }>;
    [key: string]: unknown;
  };
  updatedAt?: string;
  updatedBy?: string;
}

export const useOrganizationsStore = defineStore('organizations', () => {
  // State
  const organizations = ref<SalesTarget[]>([]);
  const selectedOrganization = ref<SalesTarget | null>(null);
  const organizationDetails = ref<OrganizationDetails | null>(null);
  const searchQuery = ref('');
  const searchResults = ref<SalesTarget[]>([]);
  const isLoading = ref(false);
  const isSearching = ref(false);
  const isSaving = ref(false);
  const error = ref<string | null>(null);
  const totalResults = ref(0);
  const currentPage = ref(0);
  const hasMore = ref(false);

  // Filters
  const filterType = ref<OrganizationType | ''>('');
  const filterTags = ref<string[]>([]);
  const filterConference = ref('');
  const filterState = ref('');

  // Computed
  const displayedOrganizations = computed(() => {
    // Show search results if any filter or search is active
    if (searchQuery.value.trim() || hasFiltersApplied.value) {
      return searchResults.value;
    }
    return organizations.value;
  });

  const hasFiltersApplied = computed(() => {
    return filterType.value !== '' || 
           filterTags.value.length > 0 || 
           filterConference.value !== '' ||
           filterState.value !== '';
  });

  // Actions
  
  /**
   * Load initial organizations (random sample for browsing)
   */
  async function loadOrganizations(count: number = 50): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      algoliaSalesService.initialize();
      const result = await algoliaSalesService.searchSalesTargets({
        hitsPerPage: count,
        page: 0
      });

      organizations.value = result.hits;
      totalResults.value = result.nbHits;
      hasMore.value = result.nbPages > 1;
      currentPage.value = 0;

      console.debug('[OrganizationsStore] Loaded', result.hits.length, 'organizations');
    } catch (err: any) {
      console.error('[OrganizationsStore] Load error:', err);
      error.value = err.message || 'Failed to load organizations';
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Load more organizations (pagination)
   */
  async function loadMore(): Promise<void> {
    if (!hasMore.value || isLoading.value) return;

    isLoading.value = true;
    try {
      algoliaSalesService.initialize();
      const nextPage = currentPage.value + 1;
      
      const filters = buildFilters();
      const result = await algoliaSalesService.searchSalesTargets({
        query: searchQuery.value,
        filters: filters || undefined,
        hitsPerPage: 50,
        page: nextPage
      });

      if (searchQuery.value || hasFiltersApplied.value) {
        searchResults.value = [...searchResults.value, ...result.hits];
      } else {
        organizations.value = [...organizations.value, ...result.hits];
      }
      
      currentPage.value = nextPage;
      hasMore.value = nextPage < result.nbPages - 1;
    } catch (err: any) {
      console.error('[OrganizationsStore] Load more error:', err);
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Search organizations by query and/or filters
   */
  async function searchOrganizations(query: string): Promise<void> {
    searchQuery.value = query;
    
    // If no query and no filters, clear search results and show all orgs
    if (!query.trim() && !hasFiltersApplied.value) {
      searchResults.value = [];
      // Load organizations if we don't have any
      if (organizations.value.length === 0) {
        await loadOrganizations();
      }
      return;
    }

    isSearching.value = true;
    error.value = null;

    try {
      algoliaSalesService.initialize();
      const filters = buildFilters();
      
      console.debug('[OrganizationsStore] Searching with:', { query, filters });
      
      const result = await algoliaSalesService.searchSalesTargets({
        query: query || '',
        filters: filters || undefined,
        hitsPerPage: 50,
        page: 0
      });

      searchResults.value = result.hits;
      totalResults.value = result.nbHits;
      hasMore.value = result.nbPages > 1;
      currentPage.value = 0;

      console.debug('[OrganizationsStore] Search found', result.nbHits, 'results');
    } catch (err: any) {
      console.error('[OrganizationsStore] Search error:', err);
      error.value = err.message || 'Search failed';
    } finally {
      isSearching.value = false;
    }
  }

  /**
   * Apply filters and search
   */
  async function applyFilters(): Promise<void> {
    await searchOrganizations(searchQuery.value);
  }

  /**
   * Clear all filters
   */
  function clearFilters(): void {
    filterType.value = '';
    filterTags.value = [];
    filterConference.value = '';
    filterState.value = '';
    searchQuery.value = '';
    searchResults.value = [];
  }

  /**
   * Conference name mappings for Algolia filters
   * The index may have full names, abbreviations, or variations
   */
  const conferenceFilters: Record<string, string> = {
    'SEC': 'conference:SEC OR conference:"Southeastern Conference" OR conference:"Southeastern Conference (SEC)"',
    'Big Ten': 'conference:"Big Ten" OR conference:"Big Ten Conference"',
    'ACC': 'conference:ACC OR conference:"Atlantic Coast Conference" OR conference:"Atlantic Coast Conference (ACC)"',
    'Pac-12': 'conference:"Pac-12" OR conference:"Pac-12 Conference"',
    'Big 12': 'conference:"Big 12" OR conference:"Big 12 Conference"',
    'Big East': 'conference:"Big East" OR conference:"Big East Conference"',
    'American Athletic': 'conference:"American Athletic" OR conference:"American Athletic Conference" OR conference:AAC',
    'Mountain West': 'conference:"Mountain West" OR conference:"Mountain West Conference"'
  };

  /**
   * Build Algolia filter string from current filters
   */
  function buildFilters(): string | null {
    const filters: string[] = [];

    if (filterType.value) {
      filters.push(`type:"${filterType.value}"`);
    }

    if (filterTags.value.length > 0) {
      const tagFilters = filterTags.value.map(tag => `tags:"${tag}"`).join(' OR ');
      filters.push(`(${tagFilters})`);
    }

    if (filterConference.value) {
      // Use the conference filter mapping if available, otherwise use exact match
      const confFilter = conferenceFilters[filterConference.value] || `conference:"${filterConference.value}"`;
      filters.push(`(${confFilter})`);
    }

    if (filterState.value) {
      filters.push(`state:"${filterState.value}"`);
    }

    return filters.length > 0 ? filters.join(' AND ') : null;
  }

  /**
   * Select an organization for viewing/editing
   */
  async function selectOrganization(salesTarget: SalesTarget): Promise<void> {
    selectedOrganization.value = salesTarget;
    await loadOrganizationDetails(salesTarget.organizationId);
  }

  /**
   * Load full organization details from Firestore
   */
  async function loadOrganizationDetails(organizationId: string): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      const docRef = doc(db, 'organizations', organizationId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        organizationDetails.value = {
          id: docSnap.id,
          ...docSnap.data()
        } as OrganizationDetails;
      } else {
        organizationDetails.value = null;
      }
    } catch (err: any) {
      console.error('[OrganizationsStore] Load details error:', err);
      error.value = err.message || 'Failed to load organization details';
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Update organization data and track the changes
   * Returns the number of fields updated (for points calculation)
   */
  async function updateOrganization(
    organizationId: string,
    updates: Partial<OrganizationDetails>
  ): Promise<{ success: boolean; fieldsUpdated: number }> {
    const { user } = useAuth();
    if (!user.value) {
      return { success: false, fieldsUpdated: 0 };
    }

    isSaving.value = true;
    error.value = null;

    try {
      const docRef = doc(db, 'organizations', organizationId);
      const docSnap = await getDoc(docRef);

      // Get current data to track changes
      const currentData = docSnap.exists() ? docSnap.data() : {};
      const fieldsUpdated: string[] = [];
      const previousValues: Record<string, unknown> = {};
      const newValues: Record<string, unknown> = {};

      // Track what changed
      for (const [key, value] of Object.entries(updates)) {
        if (JSON.stringify(currentData[key]) !== JSON.stringify(value)) {
          fieldsUpdated.push(key);
          previousValues[key] = currentData[key];
          newValues[key] = value;
        }
      }

      if (fieldsUpdated.length === 0) {
        return { success: true, fieldsUpdated: 0 };
      }

      // Prepare update data
      const updateData: Record<string, unknown> = {
        ...updates,
        updatedAt: new Date().toISOString(),
        updatedBy: user.value.uid,
        'sourceMetadata.lastEditedAt': new Date().toISOString(),
        'sourceMetadata.lastEditedBy': user.value.uid
      };

      // Update the document
      await updateDoc(docRef, updateData);

      // Log the update for tracking (can be used for audit trail)
      console.debug('[OrganizationsStore] Updated organization:', {
        organizationId,
        fieldsUpdated,
        userId: user.value.uid
      });

      // Refresh organization details
      await loadOrganizationDetails(organizationId);

      return { success: true, fieldsUpdated: fieldsUpdated.length };
    } catch (err: any) {
      console.error('[OrganizationsStore] Update error:', err);
      error.value = err.message || 'Failed to update organization';
      return { success: false, fieldsUpdated: 0 };
    } finally {
      isSaving.value = false;
    }
  }

  /**
   * Get organizations by type
   */
  async function getOrganizationsByType(type: OrganizationType): Promise<SalesTarget[]> {
    try {
      algoliaSalesService.initialize();
      const result = await algoliaSalesService.searchSalesTargets({
        filters: `type:"${type}"`,
        hitsPerPage: 100
      });
      return result.hits;
    } catch (err) {
      console.error('[OrganizationsStore] Get by type error:', err);
      return [];
    }
  }

  /**
   * Get organizations by tag
   */
  async function getOrganizationsByTag(tag: string): Promise<SalesTarget[]> {
    try {
      algoliaSalesService.initialize();
      const result = await algoliaSalesService.searchSalesTargets({
        filters: `tags:"${tag}"`,
        hitsPerPage: 100
      });
      return result.hits;
    } catch (err) {
      console.error('[OrganizationsStore] Get by tag error:', err);
      return [];
    }
  }

  /**
   * Get organizations by conference
   */
  async function getOrganizationsByConference(conference: string): Promise<SalesTarget[]> {
    try {
      algoliaSalesService.initialize();
      const result = await algoliaSalesService.searchSalesTargets({
        filters: `conference:"${conference}"`,
        hitsPerPage: 200
      });
      return result.hits;
    } catch (err) {
      console.error('[OrganizationsStore] Get by conference error:', err);
      return [];
    }
  }

  /**
   * Clear selection
   */
  function clearSelection(): void {
    selectedOrganization.value = null;
    organizationDetails.value = null;
  }

  /**
   * Reset store
   */
  function reset(): void {
    organizations.value = [];
    selectedOrganization.value = null;
    organizationDetails.value = null;
    searchQuery.value = '';
    searchResults.value = [];
    isLoading.value = false;
    isSearching.value = false;
    isSaving.value = false;
    error.value = null;
    totalResults.value = 0;
    currentPage.value = 0;
    hasMore.value = false;
    clearFilters();
  }

  return {
    // State
    organizations,
    selectedOrganization,
    organizationDetails,
    searchQuery,
    searchResults,
    isLoading,
    isSearching,
    isSaving,
    error,
    totalResults,
    currentPage,
    hasMore,
    // Filters
    filterType,
    filterTags,
    filterConference,
    filterState,
    // Computed
    displayedOrganizations,
    hasFiltersApplied,
    // Actions
    loadOrganizations,
    loadMore,
    searchOrganizations,
    applyFilters,
    clearFilters,
    selectOrganization,
    loadOrganizationDetails,
    updateOrganization,
    getOrganizationsByType,
    getOrganizationsByTag,
    getOrganizationsByConference,
    clearSelection,
    reset
  };
});


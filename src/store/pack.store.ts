import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  serverTimestamp,
  Timestamp,
  collection,
  query,
  where,
  getDocs,
  orderBy
} from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import { useAuth } from '@/composables/useAuth';
import { algoliaSalesService } from '@/services/algolia-sales.service';
import { institutionContactsService } from '@/services/institution-contacts.service';
import type { SalesPack, SalesTarget, PackType, PackDefinition, ResearchQuality } from '@/types';

export const usePackStore = defineStore('pack', () => {
  // State
  const currentPack = ref<SalesPack | null>(null);
  const salesTargets = ref<SalesTarget[]>([]);
  const currentIndex = ref(0);
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  
  // Pack definitions from Firestore
  const packDefinitions = ref<PackDefinition[]>([]);
  const packDefinitionsLoaded = ref(false);

  // Computed
  const currentSalesTarget = computed(() => {
    if (currentIndex.value >= 0 && currentIndex.value < salesTargets.value.length) {
      return salesTargets.value[currentIndex.value];
    }
    return null;
  });

  // Legacy alias for backward compatibility
  const currentOrganization = currentSalesTarget;
  const organizations = salesTargets;

  const progress = computed(() => {
    if (!currentPack.value) return 0;
    const completed = currentPack.value.completedIds?.length ?? 0;
    const total = currentPack.value.salesTargetIds?.length ?? 0;
    return total > 0 ? (completed / total) * 100 : 0;
  });

  const completedCount = computed(() => currentPack.value?.completedIds?.length ?? 0);
  const totalCount = computed(() => currentPack.value?.salesTargetIds?.length ?? 0);
  const remainingCount = computed(() => totalCount.value - completedCount.value);
  const isPackComplete = computed(() => totalCount.value > 0 && remainingCount.value === 0);
  
  // Pack definition helpers
  const activePackDefinitions = computed(() => 
    packDefinitions.value.filter(p => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder)
  );
  
  const packDefinitionsByCategory = computed(() => {
    const byCategory: Record<string, PackDefinition[]> = {};
    for (const pack of activePackDefinitions.value) {
      if (!byCategory[pack.category]) {
        byCategory[pack.category] = [];
      }
      byCategory[pack.category].push(pack);
    }
    return byCategory;
  });

  // Actions
  
  /**
   * Fetch pack definitions from Firestore
   * Should be called once on app init
   */
  async function fetchPackDefinitions(): Promise<void> {
    if (packDefinitionsLoaded.value) return;
    
    try {
      const packDefsRef = collection(db, 'pack_definitions');
      const q = query(packDefsRef, orderBy('sortOrder', 'asc'));
      const snapshot = await getDocs(q);
      
      const defs: PackDefinition[] = [];
      const filters: Record<string, string | null> = {};
      
      snapshot.docs.forEach(doc => {
        const data = doc.data() as PackDefinition;
        defs.push({ ...data, id: doc.id });
        filters[doc.id] = data.filter;
      });
      
      packDefinitions.value = defs;
      packDefinitionsLoaded.value = true;
      
      // Update Algolia service with dynamic filters
      algoliaSalesService.setPackFilters(filters);
      
      console.debug('[PackStore] Loaded', defs.length, 'pack definitions');
    } catch (err) {
      console.error('[PackStore] Failed to fetch pack definitions:', err);
      // Continue without dynamic packs - will use fallback filters
    }
  }
  
  /**
   * Get a pack definition by ID
   */
  function getPackDefinition(packId: string): PackDefinition | undefined {
    return packDefinitions.value.find(p => p.id === packId);
  }

  async function loadOrCreateTodaysPack(packType: PackType = 'random'): Promise<void> {
    const { user } = useAuth();
    if (!user.value) {
      console.warn('[PackStore] No authenticated user');
      return;
    }

    isLoading.value = true;
    error.value = null;

    try {
      // Ensure pack definitions are loaded first
      await fetchPackDefinitions();
      const today = new Date().toISOString().split('T')[0];
      const packId = `${today}_${user.value.uid}`;
      const packRef = doc(db, 'sales_packs', packId);
      const packSnap = await getDoc(packRef);

      if (packSnap.exists()) {
        // Load existing pack
        currentPack.value = { id: packId, ...packSnap.data() } as SalesPack;
        console.debug('[PackStore] Loaded existing pack:', packId);
        
        // Load sales targets
        await loadPackSalesTargets();
      } else {
        // Create new pack
        await createNewPack(packType);
      }
    } catch (err: any) {
      console.error('[PackStore] Load pack error:', err);
      error.value = err.message || 'Failed to load pack';
    } finally {
      isLoading.value = false;
    }
  }

  async function createNewPack(packType: PackType = 'random'): Promise<void> {
    const { user } = useAuth();
    if (!user.value) return;

    isLoading.value = true;
    error.value = null;

    try {
      // Get previously contacted sales target IDs
      const contactedIds = await getContactedSalesTargetIds();
      
      // Initialize Algolia and get random pack of sales targets
      algoliaSalesService.initialize();
      const packTargets = await algoliaSalesService.getRandomPack(packType, 10, contactedIds);
      
      if (packTargets.length === 0) {
        throw new Error('No sales targets available for this pack type');
      }

      const today = new Date().toISOString().split('T')[0];
      const packId = `${today}_${user.value.uid}`;
      
      const newPack: Omit<SalesPack, 'id'> = {
        userId: user.value.uid,
        date: today,
        packType,
        salesTargetIds: packTargets.map(t => t.id),
        completedIds: [],
        createdAt: serverTimestamp() as unknown as Timestamp
      };

      const packRef = doc(db, 'sales_packs', packId);
      await setDoc(packRef, newPack);

      currentPack.value = { id: packId, ...newPack } as SalesPack;
      salesTargets.value = packTargets;
      currentIndex.value = 0;

      console.debug('[PackStore] Created new pack:', packId, 'with', packTargets.length, 'sales targets');
    } catch (err: any) {
      console.error('[PackStore] Create pack error:', err);
      error.value = err.message || 'Failed to create pack';
    } finally {
      isLoading.value = false;
    }
  }

  async function loadPackSalesTargets(): Promise<void> {
    if (!currentPack.value) return;

    try {
      algoliaSalesService.initialize();
      
      // Support both new salesTargetIds and legacy organizationIds
      const targetIds = currentPack.value.salesTargetIds || currentPack.value.organizationIds || [];
      const targets = await algoliaSalesService.getSalesTargetsByIds(targetIds);
      
      // Enrich targets with contact info from Firestore
      const enrichedTargets = await Promise.all(
        targets.map(async (target) => {
          // Skip if missing required IDs
          if (!target.organizationId || !target.institutionId) {
            return target;
          }

          try {
            // Load contacts for this institution
            const contacts = await institutionContactsService.list(
              target.organizationId,
              target.institutionId
            );

            if (contacts.length > 0) {
              // Find primary contact or use first contact
              const primaryContact = contacts.find(c => c.isPrimary) || contacts[0];
              
              // Merge contact info into sales target
              return {
                ...target,
                hasContacts: true,
                hasEmail: !!primaryContact.email,
                primaryContactName: primaryContact.name,
                primaryContactEmail: primaryContact.email,
                researchQuality: primaryContact.researchQuality
              };
            }
          } catch (contactErr) {
            // Log but don't fail - contacts might not exist yet
            console.debug('[PackStore] No contacts found for', target.organizationId, '/', target.institutionId);
          }

          return target;
        })
      );
      
      salesTargets.value = enrichedTargets;
      
      // Find the first non-completed target
      const firstIncomplete = enrichedTargets.findIndex(
        target => !currentPack.value?.completedIds.includes(target.id)
      );
      currentIndex.value = firstIncomplete >= 0 ? firstIncomplete : 0;

      console.debug('[PackStore] Loaded', enrichedTargets.length, 'sales targets with contact enrichment');
    } catch (err: any) {
      console.error('[PackStore] Load sales targets error:', err);
      error.value = err.message || 'Failed to load sales targets';
    }
  }

  // Legacy alias for backward compatibility
  const loadPackOrganizations = loadPackSalesTargets;

  async function getContactedSalesTargetIds(): Promise<string[]> {
    const { user } = useAuth();
    if (!user.value) return [];

    try {
      const outreachRef = collection(db, 'sales_outreach');
      const q = query(outreachRef, where('userId', '==', user.value.uid));
      const snapshot = await getDocs(q);
      
      // Support both new salesTargetId and legacy organizationId
      const ids = snapshot.docs.map(doc => doc.data().salesTargetId || doc.data().organizationId);
      return [...new Set(ids)]; // Deduplicate
    } catch (err) {
      console.error('[PackStore] Get contacted IDs error:', err);
      return [];
    }
  }

  // Legacy alias for backward compatibility
  const getContactedOrganizationIds = getContactedSalesTargetIds;

  async function markSalesTargetComplete(salesTargetId: string): Promise<void> {
    if (!currentPack.value) return;

    try {
      const packRef = doc(db, 'sales_packs', currentPack.value.id);
      const updatedCompleted = [...currentPack.value.completedIds, salesTargetId];
      
      await updateDoc(packRef, {
        completedIds: updatedCompleted
      });

      currentPack.value = {
        ...currentPack.value,
        completedIds: updatedCompleted
      };

      console.debug('[PackStore] Marked sales target complete:', salesTargetId);
    } catch (err: any) {
      console.error('[PackStore] Mark complete error:', err);
    }
  }

  // Legacy alias for backward compatibility
  const markOrganizationComplete = markSalesTargetComplete;

  function nextSalesTarget(): void {
    if (currentIndex.value < salesTargets.value.length - 1) {
      currentIndex.value++;
    }
  }

  // Legacy alias for backward compatibility
  const nextOrganization = nextSalesTarget;

  function previousSalesTarget(): void {
    if (currentIndex.value > 0) {
      currentIndex.value--;
    }
  }

  // Legacy alias for backward compatibility
  const previousOrganization = previousSalesTarget;

  function goToSalesTarget(index: number): void {
    if (index >= 0 && index < salesTargets.value.length) {
      currentIndex.value = index;
    }
  }

  // Legacy alias for backward compatibility
  const goToOrganization = goToSalesTarget;

  function skipSalesTarget(): void {
    nextSalesTarget();
  }

  // Legacy alias for backward compatibility
  const skipOrganization = skipSalesTarget;

  /**
   * Update a sales target's contact info in the local state
   * This is used after research is saved to immediately reflect the new contact info
   */
  function updateSalesTargetContact(
    salesTargetId: string, 
    contactInfo: {
      primaryContactName: string;
      primaryContactEmail: string;
      hasContacts: boolean;
      hasEmail: boolean;
      researchQuality?: ResearchQuality;
    }
  ): void {
    const targetIndex = salesTargets.value.findIndex(t => t.id === salesTargetId);
    if (targetIndex >= 0) {
      salesTargets.value[targetIndex] = {
        ...salesTargets.value[targetIndex],
        ...contactInfo
      };
      console.debug('[PackStore] Updated sales target contact info:', salesTargetId);
    }
  }

  function reset(): void {
    currentPack.value = null;
    salesTargets.value = [];
    currentIndex.value = 0;
    isLoading.value = false;
    error.value = null;
  }

  /**
   * Delete today's pack and reset to show pack selector
   * Use when user wants to change pack type
   */
  async function deleteTodaysPack(): Promise<void> {
    const { user } = useAuth();
    if (!user.value) return;

    try {
      const today = new Date().toISOString().split('T')[0];
      const packId = `${today}_${user.value.uid}`;
      const packRef = doc(db, 'sales_packs', packId);
      
      // Delete the pack document so user can create a new one
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(packRef);
      
      console.debug('[PackStore] Deleted pack:', packId);
      
      // Reset local state
      reset();
    } catch (err: any) {
      console.error('[PackStore] Delete pack error:', err);
      error.value = err.message || 'Failed to delete pack';
    }
  }

  return {
    // State
    currentPack,
    salesTargets,
    organizations, // Legacy alias
    currentIndex,
    isLoading,
    error,
    // Pack definitions
    packDefinitions,
    packDefinitionsLoaded,
    activePackDefinitions,
    packDefinitionsByCategory,
    // Computed
    currentSalesTarget,
    currentOrganization, // Legacy alias
    progress,
    completedCount,
    totalCount,
    remainingCount,
    isPackComplete,
    // Actions
    fetchPackDefinitions,
    getPackDefinition,
    loadOrCreateTodaysPack,
    createNewPack,
    loadPackSalesTargets,
    loadPackOrganizations, // Legacy alias
    markSalesTargetComplete,
    markOrganizationComplete, // Legacy alias
    nextSalesTarget,
    nextOrganization, // Legacy alias
    previousSalesTarget,
    previousOrganization, // Legacy alias
    goToSalesTarget,
    goToOrganization, // Legacy alias
    skipSalesTarget,
    skipOrganization, // Legacy alias
    updateSalesTargetContact,
    reset,
    deleteTodaysPack
  };
});


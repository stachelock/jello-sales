/**
 * Contacts Store
 * Manages institution contacts state and operations
 */
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { 
  institutionContactsService, 
  type InstitutionContact, 
  type InstitutionContactInput 
} from '@/services/institution-contacts.service';

export const useContactsStore = defineStore('contacts', () => {
  // State
  const contacts = ref<InstitutionContact[]>([]);
  const myContacts = ref<InstitutionContact[]>([]);
  const currentContact = ref<InstitutionContact | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  // Computed
  const contactsByOrganization = computed(() => {
    const grouped: Record<string, InstitutionContact[]> = {};
    for (const contact of contacts.value) {
      const key = `${contact.organizationId || 'unknown'}_${contact.institutionId || 'unknown'}`;
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(contact);
    }
    return grouped;
  });

  const myContactsCount = computed(() => myContacts.value.length);
  
  // Contacts that can receive an email (researched but not yet emailed)
  const emailableContacts = computed(() => 
    myContacts.value.filter((c: any) => 
      c.email && c._outreachStatus === 'researched'
    )
  );

  // Actions
  
  /**
   * Load contacts for a specific institution
   */
  async function loadInstitutionContacts(
    organizationId: string,
    institutionId: string
  ): Promise<InstitutionContact[]> {
    isLoading.value = true;
    error.value = null;

    try {
      const result = await institutionContactsService.list(organizationId, institutionId);
      // Add org/institution IDs to each contact for reference
      const enrichedContacts = result.map(c => ({
        ...c,
        organizationId,
        institutionId
      }));
      
      // Merge with existing contacts (don't duplicate)
      const existingIds = new Set(contacts.value.map(c => c.id));
      const newContacts = enrichedContacts.filter(c => !existingIds.has(c.id));
      contacts.value = [...contacts.value, ...newContacts];
      
      console.debug('[ContactsStore] Loaded', result.length, 'contacts for', organizationId, '/', institutionId);
      return enrichedContacts;
    } catch (err: any) {
      console.error('[ContactsStore] Load contacts error:', err);
      error.value = err.message || 'Failed to load contacts';
      return [];
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Load all contacts created by the current user
   * This queries the sales_outreach collection to find unique contacts
   */
  async function loadMyContacts(): Promise<void> {
    const { user } = useAuth();
    if (!user.value) {
      console.warn('[ContactsStore] Cannot load contacts: user not authenticated');
      return;
    }

    isLoading.value = true;
    error.value = null;

    try {
      // We get the user's contacts from sales_outreach records
      // Each outreach record contains contact info that we saved
      const { collection, query, where, getDocs } = await import('firebase/firestore');
      const { db } = await import('@/firebase/firestore');
      
      console.debug('[ContactsStore] Loading contacts for user:', user.value.uid);
      
      const outreachRef = collection(db, 'sales_outreach');
      
      // Simple query without orderBy to avoid needing composite index
      // We'll sort in memory instead
      const q = query(
        outreachRef,
        where('userId', '==', user.value.uid)
      );

      const snapshot = await getDocs(q);
      
      console.debug('[ContactsStore] Found', snapshot.docs.length, 'outreach records');
      
      // Extract unique contacts from outreach records
      const contactsMap = new Map<string, InstitutionContact & { 
        _organizationName?: string; 
        _institutionName?: string; 
        _targetName?: string;
        _createdAtTimestamp?: number;
        _outreachStatus?: 'researched' | 'emailed' | 'responded' | 'converted';
        _outreachId?: string;
      }>();
      
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        
        // Skip records without contact email
        if (!data.contactEmail && !data.contactName) {
          console.debug('[ContactsStore] Skipping record without contact info:', doc.id);
          return;
        }
        
        const contactKey = `${data.organizationId || 'unknown'}_${data.institutionId || 'unknown'}_${data.contactEmail || data.contactName}`;
        
        // Get timestamp for sorting
        let createdAtTimestamp = 0;
        let createdAtIso = new Date().toISOString();
        if (data.createdAt) {
          if (typeof data.createdAt.toDate === 'function') {
            const date = data.createdAt.toDate();
            createdAtTimestamp = date.getTime();
            createdAtIso = date.toISOString();
          } else if (data.createdAt.seconds) {
            createdAtTimestamp = data.createdAt.seconds * 1000;
            createdAtIso = new Date(createdAtTimestamp).toISOString();
          }
        }
        
        if (!contactsMap.has(contactKey)) {
          contactsMap.set(contactKey, {
            // Use the actual contact ID if stored, otherwise fall back to outreach ID
            // New records will have contactId, old records will use the fallback lookup
            id: data.contactId || doc.id,
            organizationId: data.organizationId,
            institutionId: data.institutionId,
            name: data.contactName || '',
            email: data.contactEmail || '',
            title: data.contactPosition,
            phone: data.contactPhone,
            researchQuality: data.researchGrade,
            createdBy: data.userId,
            createdAt: createdAtIso,
            _createdAtTimestamp: createdAtTimestamp,
            // Include display names for convenience
            _organizationName: data.organizationName,
            _institutionName: data.institutionName,
            _targetName: data.targetName,
            // Track outreach status for email functionality
            _outreachStatus: data.status || 'researched',
            _outreachId: doc.id,
          });
        }
      });

      // Sort by createdAt descending (most recent first)
      const sortedContacts = Array.from(contactsMap.values())
        .sort((a, b) => (b._createdAtTimestamp || 0) - (a._createdAtTimestamp || 0));
      
      myContacts.value = sortedContacts;
      console.debug('[ContactsStore] Loaded', myContacts.value.length, 'unique contacts for user');
      
      if (myContacts.value.length > 0) {
        console.debug('[ContactsStore] First contact:', myContacts.value[0]);
      }
    } catch (err: any) {
      console.error('[ContactsStore] Load my contacts error:', err);
      console.error('[ContactsStore] Error details:', err.code, err.message);
      error.value = err.message || 'Failed to load contacts';
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Save a new contact
   */
  async function saveContact(
    organizationId: string,
    institutionId: string,
    contact: InstitutionContactInput
  ): Promise<InstitutionContact | null> {
    isLoading.value = true;
    error.value = null;

    try {
      const result = await institutionContactsService.save(organizationId, institutionId, contact);
      
      if (result) {
        // Add to local state
        const enrichedContact = { ...result, organizationId, institutionId };
        contacts.value = [...contacts.value, enrichedContact];
        console.debug('[ContactsStore] Saved contact:', result.id);
      }
      
      return result;
    } catch (err: any) {
      console.error('[ContactsStore] Save contact error:', err);
      error.value = err.message || 'Failed to save contact';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Update an existing contact
   * Also updates the sales_outreach record if outreachId is provided
   */
  async function updateContact(
    organizationId: string,
    institutionId: string,
    contactId: string,
    updates: Partial<InstitutionContactInput>,
    outreachId?: string,
    originalEmail?: string
  ): Promise<InstitutionContact | null> {
    isLoading.value = true;
    error.value = null;

    try {
      const result = await institutionContactsService.update(organizationId, institutionId, contactId, updates, originalEmail);
      
      if (result) {
        // Update local contacts state
        const index = contacts.value.findIndex(c => c.id === contactId);
        if (index >= 0) {
          contacts.value[index] = { ...contacts.value[index], ...result };
        }
        
        // Update myContacts local state (by contactId or email match)
        const myIndex = myContacts.value.findIndex(c => 
          c.id === contactId || c.email?.toLowerCase() === updates.email?.toLowerCase()
        );
        if (myIndex >= 0) {
          myContacts.value[myIndex] = { 
            ...myContacts.value[myIndex], 
            ...updates,
            name: updates.name || myContacts.value[myIndex].name,
            email: updates.email || myContacts.value[myIndex].email,
            title: updates.title,
            phone: updates.phone,
            researchQuality: updates.researchQuality
          };
        }
        
        // Also update the sales_outreach record if we have the outreach ID
        if (outreachId) {
          try {
            const { doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
            const { db } = await import('@/firebase/firestore');
            
            const outreachRef = doc(db, 'sales_outreach', outreachId);
            const outreachUpdates: Record<string, unknown> = {
              updatedAt: serverTimestamp()
            };
            
            // Map contact fields to outreach fields
            if (updates.name !== undefined) outreachUpdates.contactName = updates.name;
            if (updates.email !== undefined) outreachUpdates.contactEmail = updates.email;
            if (updates.title !== undefined) outreachUpdates.contactPosition = updates.title;
            if (updates.phone !== undefined) outreachUpdates.contactPhone = updates.phone;
            if (updates.researchQuality !== undefined) outreachUpdates.researchGrade = updates.researchQuality;
            
            await updateDoc(outreachRef, outreachUpdates);
            console.debug('[ContactsStore] Also updated sales_outreach record:', outreachId);
          } catch (outreachErr) {
            // Don't fail the whole operation if outreach update fails
            console.warn('[ContactsStore] Failed to update sales_outreach record:', outreachErr);
          }
        }
        
        console.debug('[ContactsStore] Updated contact:', contactId);
      }
      
      return result;
    } catch (err: any) {
      console.error('[ContactsStore] Update contact error:', err);
      error.value = err.message || 'Failed to update contact';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Delete a contact
   */
  async function deleteContact(
    organizationId: string,
    institutionId: string,
    contactId: string,
    email?: string,
    name?: string
  ): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const success = await institutionContactsService.delete(organizationId, institutionId, contactId, email, name);
      
      if (success) {
        // Remove from local state
        contacts.value = contacts.value.filter(c => c.id !== contactId);
        console.debug('[ContactsStore] Deleted contact:', contactId);
      }
      
      return success;
    } catch (err: any) {
      console.error('[ContactsStore] Delete contact error:', err);
      error.value = err.message || 'Failed to delete contact';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Get contacts for a specific institution from local state
   */
  function getContactsForInstitution(
    organizationId: string,
    institutionId: string
  ): InstitutionContact[] {
    return contacts.value.filter(
      c => c.organizationId === organizationId && c.institutionId === institutionId
    );
  }

  /**
   * Check if a contact can be emailed (has email and hasn't been emailed yet)
   */
  function canSendEmailToContact(contact: any): boolean {
    return contact.email && contact._outreachStatus === 'researched';
  }

  /**
   * Update outreach status after sending email
   * Returns true if this is the first email (points should be awarded)
   */
  async function markContactAsEmailed(outreachId: string): Promise<boolean> {
    try {
      const { doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
      const { db } = await import('@/firebase/firestore');
      
      const outreachRef = doc(db, 'sales_outreach', outreachId);
      await updateDoc(outreachRef, {
        status: 'emailed',
        sentAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      // Update local state
      const contact = myContacts.value.find((c: any) => c._outreachId === outreachId);
      if (contact) {
        (contact as any)._outreachStatus = 'emailed';
      }
      
      console.debug('[ContactsStore] Marked contact as emailed:', outreachId);
      return true;
    } catch (err: any) {
      console.error('[ContactsStore] Mark as emailed error:', err);
      throw err;
    }
  }

  /**
   * Set current contact for viewing/editing
   */
  function setCurrentContact(contact: InstitutionContact | null): void {
    currentContact.value = contact;
  }

  /**
   * Clear all state
   */
  function reset(): void {
    contacts.value = [];
    myContacts.value = [];
    currentContact.value = null;
    isLoading.value = false;
    error.value = null;
  }

  return {
    // State
    contacts,
    myContacts,
    currentContact,
    isLoading,
    error,
    // Computed
    contactsByOrganization,
    myContactsCount,
    emailableContacts,
    // Actions
    loadInstitutionContacts,
    loadMyContacts,
    saveContact,
    updateContact,
    deleteContact,
    getContactsForInstitution,
    setCurrentContact,
    canSendEmailToContact,
    markContactAsEmailed,
    reset
  };
});


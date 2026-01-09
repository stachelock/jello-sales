/**
 * Institution Contacts Service
 * Handles CRUD operations for research contacts via firekitTsOnCallFirestoreSwitch
 * 
 * Firestore path: organizations/{organizationId}/institutions/{institutionId}/contacts/{contactId}
 * 
 * The service uses firekit-ts which automatically handles:
 * - createdAt/createdBy timestamps on set
 * - updatedAt/updatedBy timestamps on update
 */

import { useFunctionsStore } from '@/store/functions.store';

/**
 * Research quality rating (1-5 stars)
 */
export type ResearchQuality = 1 | 2 | 3 | 4 | 5;

/**
 * Quality rating labels
 */
export const QUALITY_LABELS: Record<ResearchQuality, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent'
};

/**
 * Individual research contact for an institution
 * This represents a contact person discovered during research
 */
export interface InstitutionContact {
  /** Unique identifier for the contact (auto-generated if not provided) */
  id: string;
  
  /** Parent organization ID (e.g., "pi_kappa_alpha") */
  organizationId?: string;
  
  /** Institution ID (e.g., "Auburn University") */
  institutionId?: string;
  
  /** Contact's full name (required) */
  name: string;
  
  /** Contact's email address (required) */
  email: string;
  
  /** Position or title (e.g., "President", "Advisor") */
  title?: string;
  
  /** Phone number */
  phone?: string;
  
  /** Research quality rating (1-5) */
  researchQuality?: ResearchQuality;
  
  /** Additional notes about the contact or research */
  notes?: string;
  
  /** Is this the primary contact for the institution? */
  isPrimary?: boolean;
  
  // Audit fields (managed by firekit-ts)
  /** User ID who added this contact */
  createdBy?: string;
  /** ISO timestamp when contact was added */
  createdAt?: string;
  /** User ID who last updated this contact */
  updatedBy?: string;
  /** ISO timestamp when contact was last updated */
  updatedAt?: string;
}

/**
 * Payload for creating/updating a research contact
 * Omits server-managed fields
 */
export interface InstitutionContactInput {
  name: string;
  email: string;
  title?: string;
  phone?: string;
  researchQuality?: ResearchQuality;
  notes?: string;
  isPrimary?: boolean;
}

/**
 * Generate a unique contact ID
 */
function generateContactId(): string {
  return `contact_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Build the Firestore path for a contact document
 * Path: organizations/{organizationId}/institutions/{institutionId}/contacts/{contactId}
 */
function buildContactPath(organizationId: string, institutionId: string, contactId: string): string {
  return `organizations/${organizationId}/institutions/${institutionId}/contacts/${contactId}`;
}

/**
 * Build the Firestore path for the contacts collection
 * Path: organizations/{organizationId}/institutions/{institutionId}/contacts
 */
function buildContactsCollectionPath(organizationId: string, institutionId: string): string {
  return `organizations/${organizationId}/institutions/${institutionId}/contacts`;
}

/**
 * Firestore switch response type
 */
interface FirestoreSwitchResponse<T = unknown> {
  type: 'Success' | 'Error';
  message?: string;
  data?: T;
}

/**
 * Save a new research contact for an institution
 * Uses 'set' action which adds createdAt/createdBy timestamps
 * 
 * @param organizationId - The parent organization ID (e.g., "pi_kappa_alpha")
 * @param institutionId - The institution ID (e.g., "Auburn University")
 * @param contact - The contact data to save
 * @returns The saved contact with server-generated fields
 */
export async function saveInstitutionContact(
  organizationId: string,
  institutionId: string,
  contact: InstitutionContactInput
): Promise<InstitutionContact | null> {
  const functionsStore = useFunctionsStore();
  const contactId = generateContactId();
  const path = buildContactPath(organizationId, institutionId, contactId);
  
  const payload: InstitutionContact = {
    id: contactId,
    organizationId,
    institutionId,
    ...contact,
  };

  try {
    console.log(`[InstitutionContactsService] Saving contact to ${path}`, payload);
    
    const response = await functionsStore.callFunction<FirestoreSwitchResponse<InstitutionContact>>({
      function_name: 'firekitTsOnCallFirestoreSwitch',
      function_payload: {
        action: 'set',
        path,
        payload,
        merge: false // New document, don't merge
      }
    });

    if (response?.type === 'Success') {
      console.log(`[InstitutionContactsService] Contact saved successfully:`, response.data);
      return response.data || payload;
    }
    
    console.error(`[InstitutionContactsService] Failed to save contact:`, response?.message);
    return null;
  } catch (error) {
    console.error(`[InstitutionContactsService] Error saving contact:`, error);
    throw error;
  }
}

/**
 * Find a contact by email within an institution's contacts collection
 * Used to resolve the correct contact ID when the ID from outreach doesn't match
 * 
 * Falls back to matching by name if email doesn't match,
 * or returns the only contact if there's just one in the collection.
 * 
 * @param organizationId - The parent organization ID
 * @param institutionId - The institution ID
 * @param email - The email to search for
 * @param name - Optional name to search for as fallback
 * @returns The contact if found, null otherwise
 */
export async function findContactByEmail(
  organizationId: string,
  institutionId: string,
  email: string,
  name?: string
): Promise<InstitutionContact | null> {
  const contacts = await listInstitutionContacts(organizationId, institutionId);
  
  // First try exact email match (case-insensitive)
  let match = contacts.find(c => c.email?.toLowerCase() === email?.toLowerCase());
  if (match) {
    console.log(`[InstitutionContactsService] Found contact by email match`);
    return match;
  }
  
  // Try matching by name if provided
  if (name) {
    match = contacts.find(c => c.name?.toLowerCase() === name?.toLowerCase());
    if (match) {
      console.log(`[InstitutionContactsService] Found contact by name match: ${name}`);
      return match;
    }
  }
  
  // If there's only one contact in this institution, use it
  // (This handles data inconsistencies between collections)
  if (contacts.length === 1) {
    console.log(`[InstitutionContactsService] Only one contact exists, using it as fallback`);
    return contacts[0];
  }
  
  console.log(`[InstitutionContactsService] Could not find contact. Searched email: "${email}", name: "${name}", found ${contacts.length} contacts`);
  return null;
}

/**
 * Update an existing research contact
 * Uses 'update' action which adds updatedAt/updatedBy timestamps
 * 
 * If the contactId doesn't exist (e.g., it's an outreach ID not a contact ID),
 * this will attempt to find the contact by email first.
 * 
 * @param organizationId - The parent organization ID
 * @param institutionId - The institution ID
 * @param contactId - The contact ID to update
 * @param updates - Partial contact data to update
 * @param originalEmail - The original email of the contact (for lookup when contactId is from outreach)
 * @returns The updated contact
 */
export async function updateInstitutionContact(
  organizationId: string,
  institutionId: string,
  contactId: string,
  updates: Partial<InstitutionContactInput>,
  originalEmail?: string
): Promise<InstitutionContact | null> {
  const functionsStore = useFunctionsStore();
  let actualContactId = contactId;
  
  // Check if the contactId looks like a contact ID (starts with 'contact_')
  // If not, we need to find the actual contact by email/name
  if (!contactId.startsWith('contact_')) {
    console.log(`[InstitutionContactsService] Contact ID "${contactId}" doesn't look like a contact ID, searching...`);
    
    // Use original email for lookup (not the new email from updates, which might have changed)
    const emailToSearch = originalEmail || updates.email;
    const nameToSearch = updates.name;
    
    if (emailToSearch || nameToSearch) {
      const existingContact = await findContactByEmail(organizationId, institutionId, emailToSearch || '', nameToSearch);
      if (existingContact) {
        actualContactId = existingContact.id;
        console.log(`[InstitutionContactsService] Found actual contact ID: ${actualContactId}`);
      } else {
        console.warn(`[InstitutionContactsService] Could not find contact, will try with provided ID`);
      }
    }
  }
  
  const path = buildContactPath(organizationId, institutionId, actualContactId);

  try {
    console.log(`[InstitutionContactsService] Updating contact at ${path}`, updates);
    
    const response = await functionsStore.callFunction<FirestoreSwitchResponse<InstitutionContact>>({
      function_name: 'firekitTsOnCallFirestoreSwitch',
      function_payload: {
        action: 'update',
        path,
        payload: updates as Record<string, unknown>
      }
    });

    if (response?.type === 'Success') {
      console.log(`[InstitutionContactsService] Contact updated successfully:`, response.data);
      return response.data || null;
    }
    
    console.error(`[InstitutionContactsService] Failed to update contact:`, response?.message);
    return null;
  } catch (error) {
    console.error(`[InstitutionContactsService] Error updating contact:`, error);
    throw error;
  }
}

/**
 * Delete a research contact
 * 
 * If the contactId doesn't exist (e.g., it's an outreach ID not a contact ID),
 * this will attempt to find the contact by email/name first.
 * 
 * @param organizationId - The parent organization ID
 * @param institutionId - The institution ID
 * @param contactId - The contact ID to delete
 * @param email - Optional email to help find the contact if contactId is from outreach
 * @param name - Optional name to help find the contact if email doesn't match
 * @returns True if deleted successfully
 */
export async function deleteInstitutionContact(
  organizationId: string,
  institutionId: string,
  contactId: string,
  email?: string,
  name?: string
): Promise<boolean> {
  const functionsStore = useFunctionsStore();
  let actualContactId = contactId;
  
  // Check if the contactId looks like a contact ID (starts with 'contact_')
  // If not, we need to find the actual contact by email/name
  if (!contactId.startsWith('contact_') && (email || name)) {
    console.log(`[InstitutionContactsService] Contact ID "${contactId}" doesn't look like a contact ID, searching...`);
    
    const existingContact = await findContactByEmail(organizationId, institutionId, email || '', name);
    if (existingContact) {
      actualContactId = existingContact.id;
      console.log(`[InstitutionContactsService] Found actual contact ID: ${actualContactId}`);
    } else {
      console.warn(`[InstitutionContactsService] Could not find contact, will try with provided ID`);
    }
  }
  
  const path = buildContactPath(organizationId, institutionId, actualContactId);

  try {
    console.log(`[InstitutionContactsService] Deleting contact at ${path}`);
    
    const response = await functionsStore.callFunction<FirestoreSwitchResponse>({
      function_name: 'firekitTsOnCallFirestoreSwitch',
      function_payload: {
        action: 'delete',
        path
      }
    });

    if (response?.type === 'Success') {
      console.log(`[InstitutionContactsService] Contact deleted successfully`);
      return true;
    }
    
    console.error(`[InstitutionContactsService] Failed to delete contact:`, response?.message);
    return false;
  } catch (error) {
    console.error(`[InstitutionContactsService] Error deleting contact:`, error);
    throw error;
  }
}

/**
 * Get a single research contact by ID
 * 
 * @param organizationId - The parent organization ID
 * @param institutionId - The institution ID
 * @param contactId - The contact ID to fetch
 * @returns The contact data or null if not found
 */
export async function getInstitutionContact(
  organizationId: string,
  institutionId: string,
  contactId: string
): Promise<InstitutionContact | null> {
  const functionsStore = useFunctionsStore();
  const path = buildContactPath(organizationId, institutionId, contactId);

  try {
    console.log(`[InstitutionContactsService] Fetching contact from ${path}`);
    
    const response = await functionsStore.callFunction<FirestoreSwitchResponse<InstitutionContact>>({
      function_name: 'firekitTsOnCallFirestoreSwitch',
      function_payload: {
        action: 'get',
        path
      }
    });

    if (response?.type === 'Success' && response.data) {
      console.log(`[InstitutionContactsService] Contact fetched:`, response.data);
      return response.data;
    }
    
    console.log(`[InstitutionContactsService] Contact not found at ${path}`);
    return null;
  } catch (error) {
    console.error(`[InstitutionContactsService] Error fetching contact:`, error);
    throw error;
  }
}

/**
 * List all contacts for an institution
 * 
 * @param organizationId - The parent organization ID
 * @param institutionId - The institution ID
 * @returns Array of contacts
 */
export async function listInstitutionContacts(
  organizationId: string,
  institutionId: string
): Promise<InstitutionContact[]> {
  const functionsStore = useFunctionsStore();
  const path = buildContactsCollectionPath(organizationId, institutionId);

  try {
    console.log(`[InstitutionContactsService] Listing contacts from ${path}`);
    
    const response = await functionsStore.callFunction<FirestoreSwitchResponse<InstitutionContact[]>>({
      function_name: 'firekitTsOnCallFirestoreSwitch',
      function_payload: {
        action: 'list',
        path
      }
    });

    if (response?.type === 'Success' && response.data) {
      console.log(`[InstitutionContactsService] Found ${response.data.length} contacts`);
      return response.data;
    }
    
    console.log(`[InstitutionContactsService] No contacts found at ${path}`);
    return [];
  } catch (error) {
    console.error(`[InstitutionContactsService] Error listing contacts:`, error);
    throw error;
  }
}

/**
 * Save or update a contact (upsert operation)
 * If contactId is provided, updates existing contact
 * Otherwise creates a new contact
 * 
 * @param organizationId - The parent organization ID
 * @param institutionId - The institution ID
 * @param contact - The contact data
 * @param existingContactId - Optional existing contact ID for updates
 * @returns The saved/updated contact
 */
export async function saveOrUpdateInstitutionContact(
  organizationId: string,
  institutionId: string,
  contact: InstitutionContactInput,
  existingContactId?: string
): Promise<InstitutionContact | null> {
  if (existingContactId) {
    return updateInstitutionContact(organizationId, institutionId, existingContactId, contact);
  }
  return saveInstitutionContact(organizationId, institutionId, contact);
}

/**
 * Export the service object for convenience
 */
export const institutionContactsService = {
  save: saveInstitutionContact,
  update: updateInstitutionContact,
  delete: deleteInstitutionContact,
  get: getInstitutionContact,
  list: listInstitutionContacts,
  saveOrUpdate: saveOrUpdateInstitutionContact,
  findByEmail: findContactByEmail,
  generateId: generateContactId,
  buildPath: buildContactPath,
  buildCollectionPath: buildContactsCollectionPath,
};

export default institutionContactsService;


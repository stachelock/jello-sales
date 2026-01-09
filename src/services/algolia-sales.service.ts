/**
 * Algolia service for Sales app
 * Queries prod_sales_targets index for sales outreach
 * 
 * Sales targets are flattened records combining:
 * - Parent organization (e.g., "Alpha Delta Pi")
 * - Institution (e.g., "Auburn University chapter")
 */

import algoliasearch, { SearchClient, SearchIndex } from 'algoliasearch';
import type { SalesTarget, PackType } from '@/types';
import type { InstitutionContact } from '@/services/institution-contacts.service';

const APPLICATION_ID = import.meta.env.VITE_ALGOLIA_SEARCH_APP_ID as string;
const SEARCH_KEY = import.meta.env.VITE_ALGOLIA_SEARCH_API_KEY as string;
const INDEX_PREFIX = import.meta.env.VITE_ALGOLIA_INDEX_PREFIX || 'prod';

// Index names
const SALES_TARGETS_INDEX = `${INDEX_PREFIX}_sales_targets`;
const CONTACTS_INDEX = `${INDEX_PREFIX}_contacts`;

/**
 * Algolia contact record (extends InstitutionContact with search fields)
 */
export interface AlgoliaContact extends InstitutionContact {
  objectID: string;
  salesTargetId: string;
  organizationName?: string;
  institutionName?: string;
  searchable_name?: string;
  searchable_email?: string;
  searchable_org?: string;
  searchable_institution?: string;
}

export interface SearchOptions {
  query?: string;
  hitsPerPage?: number;
  page?: number;
  filters?: string;
  facetFilters?: string[][];
}

export interface SearchResult<T> {
  hits: T[];
  nbHits: number;
  nbPages: number;
  page: number;
  hitsPerPage: number;
  processingTimeMS: number;
}

/**
 * Fallback pack filters for when pack definitions aren't loaded yet
 * These are overridden by dynamic pack definitions from Firestore
 */
const FALLBACK_PACK_FILTERS: Record<string, string | null> = {
  'random': null,
  'sec': 'conference:SEC OR conference:"Southeastern Conference" OR conference:"Southeastern Conference (SEC)"',
  'big-ten': 'conference:"Big Ten" OR conference:"Big Ten Conference"',
  'acc': 'conference:ACC OR conference:"Atlantic Coast Conference" OR conference:"Atlantic Coast Conference (ACC)"',
  'pac-12': 'conference:"Pac-12" OR conference:"Pac-12 Conference"',
  'big-12': 'conference:"Big 12" OR conference:"Big 12 Conference"',
  'sororities': 'tags:sorority',
  'fraternities': 'tags:fraternity',
  'civic': 'type:civic',
  'not-contacted-30': null,
};

class AlgoliaSalesService {
  private client: SearchClient | null = null;
  private index: SearchIndex | null = null;
  private contactsIndex: SearchIndex | null = null;
  private dynamicPackFilters: Record<string, string | null> = {};

  /**
   * Set dynamic pack filters from pack definitions
   * Called by pack store after fetching pack definitions from Firestore
   */
  setPackFilters(filters: Record<string, string | null>): void {
    this.dynamicPackFilters = filters;
    console.log('[AlgoliaSales] Set dynamic pack filters:', Object.keys(filters).length, 'packs');
  }

  /**
   * Get the filter for a pack type
   * Uses dynamic filters if available, falls back to hardcoded
   */
  getPackFilter(packType: string): string | null {
    // First check dynamic filters
    if (packType in this.dynamicPackFilters) {
      return this.dynamicPackFilters[packType];
    }
    // Fall back to hardcoded filters
    return FALLBACK_PACK_FILTERS[packType] ?? null;
  }

  /**
   * Initialize the Algolia client
   */
  initialize(): void {
    if (this.client) {
      return;
    }

    if (!APPLICATION_ID || !SEARCH_KEY) {
      console.error('[AlgoliaSales] Missing Algolia credentials');
      return;
    }

    this.client = algoliasearch(APPLICATION_ID, SEARCH_KEY);
    this.index = this.client.initIndex(SALES_TARGETS_INDEX);
    this.contactsIndex = this.client.initIndex(CONTACTS_INDEX);
    
    console.log('[AlgoliaSales] Client initialized', { 
      applicationId: APPLICATION_ID,
      salesTargetsIndex: SALES_TARGETS_INDEX,
      contactsIndex: CONTACTS_INDEX
    });
  }

  /**
   * Get or create the index reference
   */
  private getIndex(): SearchIndex {
    if (!this.client) {
      this.initialize();
    }

    if (!this.index) {
      throw new Error('Algolia client not initialized');
    }

    return this.index;
  }

  /**
   * Search sales targets
   */
  async searchSalesTargets(options: SearchOptions = {}): Promise<SearchResult<SalesTarget>> {
    const index = this.getIndex();
    
    const searchParams: any = {
      query: options.query || '',
      hitsPerPage: options.hitsPerPage || 100,
      page: options.page || 0,
    };

    if (options.filters) {
      searchParams.filters = options.filters;
    }

    if (options.facetFilters) {
      searchParams.facetFilters = options.facetFilters;
    }

    try {
      const response = await index.search<SalesTarget>(options.query || '', searchParams);
      
      console.log('[AlgoliaSales] Sales targets search:', {
        query: options.query,
        filters: options.filters,
        nbHits: response.nbHits,
        page: response.page
      });

      return {
        hits: response.hits,
        nbHits: response.nbHits,
        nbPages: response.nbPages,
        page: response.page,
        hitsPerPage: response.hitsPerPage,
        processingTimeMS: response.processingTimeMS
      };
    } catch (error) {
      console.error('[AlgoliaSales] Sales targets search failed:', error);
      throw error;
    }
  }

  /**
   * Get a random pack of sales targets
   */
  async getRandomPack(
    packType: PackType, 
    count: number = 10,
    excludeIds: string[] = []
  ): Promise<SalesTarget[]> {
    const filter = this.getPackFilter(packType);
    
    // First, get a larger pool to randomize from
    const poolSize = count * 10;
    
    let filters = filter || '';
    
    // Exclude already-contacted targets
    if (excludeIds.length > 0) {
      const excludeFilter = excludeIds.map(id => `NOT objectID:"${id}"`).join(' AND ');
      filters = filters ? `(${filters}) AND ${excludeFilter}` : excludeFilter;
    }

    try {
      const result = await this.searchSalesTargets({
        hitsPerPage: poolSize,
        filters: filters || undefined
      });

      // Shuffle and take the requested count
      const shuffled = this.shuffleArray([...result.hits]);
      return shuffled.slice(0, count);
    } catch (error) {
      console.error('[AlgoliaSales] Get random pack failed:', error);
      throw error;
    }
  }

  /**
   * Get a sales target by ID
   */
  async getSalesTargetById(id: string): Promise<SalesTarget | null> {
    const index = this.getIndex();
    
    try {
      const result = await index.getObject<SalesTarget>(id);
      return result;
    } catch (error: any) {
      if (error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Get multiple sales targets by IDs
   */
  async getSalesTargetsByIds(ids: string[]): Promise<SalesTarget[]> {
    const index = this.getIndex();
    
    try {
      const results = await index.getObjects<SalesTarget>(ids);
      return results.results.filter(r => r != null) as SalesTarget[];
    } catch (error) {
      console.error('[AlgoliaSales] Get sales targets by IDs failed:', error);
      throw error;
    }
  }

  /**
   * Get sales targets by organization type
   */
  async getSalesTargetsByType(type: string, count: number = 100): Promise<SalesTarget[]> {
    const result = await this.searchSalesTargets({
      filters: `type:"${type}"`,
      hitsPerPage: count
    });
    return result.hits;
  }

  /**
   * Get sales targets by target type (more specific)
   */
  async getSalesTargetsByTargetType(targetType: string, count: number = 100): Promise<SalesTarget[]> {
    const result = await this.searchSalesTargets({
      filters: `targetType:"${targetType}"`,
      hitsPerPage: count
    });
    return result.hits;
  }

  /**
   * Get sales targets by conference
   */
  async getSalesTargetsByConference(conference: string): Promise<SalesTarget[]> {
    const result = await this.searchSalesTargets({
      filters: `conference:"${conference}"`,
      hitsPerPage: 500
    });
    return result.hits;
  }

  /**
   * Get sales targets by university reference
   */
  async getSalesTargetsByUniversity(universityRef: string): Promise<SalesTarget[]> {
    const result = await this.searchSalesTargets({
      filters: `universityRef:"${universityRef}"`,
      hitsPerPage: 500
    });
    return result.hits;
  }

  /**
   * Get sales targets by MSA reference
   */
  async getSalesTargetsByMsa(msaRef: string): Promise<SalesTarget[]> {
    const result = await this.searchSalesTargets({
      filters: `msaRef:"${msaRef}"`,
      hitsPerPage: 500
    });
    return result.hits;
  }

  /**
   * Get sales targets that need research (no contacts)
   */
  async getSalesTargetsNeedingResearch(count: number = 100): Promise<SalesTarget[]> {
    const result = await this.searchSalesTargets({
      filters: 'hasContacts:false',
      hitsPerPage: count
    });
    return result.hits;
  }

  /**
   * Get sales targets with contact info
   */
  async getSalesTargetsWithContacts(count: number = 100): Promise<SalesTarget[]> {
    const result = await this.searchSalesTargets({
      filters: 'hasContacts:true AND hasEmail:true',
      hitsPerPage: count
    });
    return result.hits;
  }

  // ============================================================================
  // Legacy methods for backward compatibility
  // These map to the new SalesTarget-based methods
  // ============================================================================

  /**
   * @deprecated Use searchSalesTargets instead
   */
  async searchOrganizations(options: SearchOptions = {}): Promise<SearchResult<SalesTarget>> {
    return this.searchSalesTargets(options);
  }

  /**
   * @deprecated Use getSalesTargetById instead
   */
  async getOrganizationById(id: string): Promise<SalesTarget | null> {
    return this.getSalesTargetById(id);
  }

  /**
   * @deprecated Use getSalesTargetsByIds instead
   */
  async getOrganizationsByIds(ids: string[]): Promise<SalesTarget[]> {
    return this.getSalesTargetsByIds(ids);
  }

  /**
   * @deprecated Use getSalesTargetsByType instead
   */
  async getOrganizationsByType(type: string, count: number = 100): Promise<SalesTarget[]> {
    return this.getSalesTargetsByType(type, count);
  }

  /**
   * @deprecated Use getSalesTargetsByConference instead
   */
  async getOrganizationsByConference(conference: string): Promise<SalesTarget[]> {
    return this.getSalesTargetsByConference(conference);
  }

  /**
   * Shuffle array using Fisher-Yates algorithm
   */
  private shuffleArray<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  /**
   * Clear index cache
   */
  clearCache(): void {
    this.index = null;
    this.contactsIndex = null;
    console.log('[AlgoliaSales] Cache cleared');
  }

  // ============================================================================
  // Contacts Search Methods
  // ============================================================================

  /**
   * Get contacts index
   */
  private getContactsIndex(): SearchIndex {
    if (!this.client) {
      this.initialize();
    }

    if (!this.contactsIndex) {
      throw new Error('Algolia contacts client not initialized');
    }

    return this.contactsIndex;
  }

  /**
   * Search all contacts across organizations
   */
  async searchContacts(options: SearchOptions = {}): Promise<SearchResult<AlgoliaContact>> {
    const index = this.getContactsIndex();
    
    const searchParams: any = {
      query: options.query || '',
      hitsPerPage: options.hitsPerPage || 50,
      page: options.page || 0,
    };

    if (options.filters) {
      searchParams.filters = options.filters;
    }

    if (options.facetFilters) {
      searchParams.facetFilters = options.facetFilters;
    }

    try {
      const response = await index.search<AlgoliaContact>(options.query || '', searchParams);
      
      console.log('[AlgoliaSales] Contacts search:', {
        query: options.query,
        filters: options.filters,
        nbHits: response.nbHits,
        page: response.page
      });

      return {
        hits: response.hits,
        nbHits: response.nbHits,
        nbPages: response.nbPages,
        page: response.page,
        hitsPerPage: response.hitsPerPage,
        processingTimeMS: response.processingTimeMS
      };
    } catch (error) {
      console.error('[AlgoliaSales] Contacts search failed:', error);
      throw error;
    }
  }

  /**
   * Get contacts by sales target ID
   */
  async getContactsBySalesTarget(salesTargetId: string): Promise<AlgoliaContact[]> {
    const result = await this.searchContacts({
      filters: `salesTargetId:"${salesTargetId}"`,
      hitsPerPage: 100
    });
    return result.hits;
  }

  /**
   * Get contacts by organization ID
   */
  async getContactsByOrganization(organizationId: string): Promise<AlgoliaContact[]> {
    const result = await this.searchContacts({
      filters: `organizationId:"${organizationId}"`,
      hitsPerPage: 500
    });
    return result.hits;
  }

  /**
   * Get contacts by user (created by)
   */
  async getContactsByUser(userId: string): Promise<AlgoliaContact[]> {
    const result = await this.searchContacts({
      filters: `createdBy:"${userId}"`,
      hitsPerPage: 500
    });
    return result.hits;
  }

  /**
   * Get a single contact by ID
   */
  async getContactById(contactId: string): Promise<AlgoliaContact | null> {
    const index = this.getContactsIndex();
    
    try {
      const result = await index.getObject<AlgoliaContact>(contactId);
      return result;
    } catch (error: any) {
      if (error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Search contacts with full-text search across name, email, org, institution
   */
  async searchContactsFullText(query: string, limit: number = 50): Promise<AlgoliaContact[]> {
    if (!query.trim()) {
      return [];
    }
    
    const result = await this.searchContacts({
      query,
      hitsPerPage: limit
    });
    return result.hits;
  }
}

// Export singleton instance
export const algoliaSalesService = new AlgoliaSalesService();

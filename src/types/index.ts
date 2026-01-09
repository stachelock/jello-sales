import type { Timestamp } from 'firebase/firestore';

// ============================================================================
// Sales User Types
// ============================================================================

export interface FooterSignature {
  name: string;
  title: string;
  email: string;
  phone: string;
  calendlyLink?: string;
}

export interface SalesUser {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  currentStreak: number;
  longestStreak: number;
  totalPoints: number;
  totalContacts: number;
  totalEmailsSent: number;
  lastActiveDate: Timestamp | null;
  dailyPacksCompleted: number;
  footerSignature?: FooterSignature;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ============================================================================
// Organization Types (from Algolia)
// ============================================================================

export type OrganizationType = 
  | 'collegiate' 
  | 'civic' 
  | 'religious' 
  | 'sports' 
  | 'professional' 
  | 'hobbyist' 
  | 'cultural'
  | 'business'
  | 'nonprofit'
  | 'general';

export type SalesTargetType = 
  | 'greek_chapter'
  | 'civic_club'
  | 'professional_org'
  | 'sports_club'
  | 'religious_org'
  | 'nonprofit'
  | 'other';

export type LocationType = 
  | 'university'
  | 'metro_area'
  | 'community'
  | 'regional'
  | 'national'
  | 'international';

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

export interface OrganizationContact {
  id: string;
  name: string;
  title?: string;
  email?: string;
  phone?: string;
  isPrimary?: boolean;
  researchQuality?: ResearchQuality;
}

export interface OrganizationAddress {
  street1?: string;
  street2?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

/**
 * Additional link entry for organizations
 */
export interface OrganizationLink {
  label: string;
  url: string;
  type?: 'official' | 'social' | 'resource' | 'other';
  addedBy?: string;
  addedAt?: string;
}

/**
 * Links collection for organizations
 */
export interface OrganizationLinks {
  primaryWebsite?: string;
  additionalLinks?: OrganizationLink[];
}

/**
 * SalesTarget - A flattened record for sales outreach
 * Combines parent organization (e.g., "Alpha Delta Pi") with
 * institution (e.g., "Auburn University chapter")
 * 
 * This is the primary type used in the daily pack for research
 */
export interface SalesTarget {
  // Identifiers
  id: string;                     // Composite: "{orgId}_{institutionId}"
  objectID?: string;              // Algolia ID
  organizationId: string;         // Parent org ID (e.g., "alpha_delta_pi")
  institutionId: string;          // Institution ID (e.g., "auburn")
  
  // Display names
  name: string;                   // Full display: "Alpha Delta Pi - Auburn University"
  organizationName: string;       // Parent org: "Alpha Delta Pi"
  institutionName: string;        // Institution: "Auburn University"
  chapterDesignation?: string;    // e.g., "Alpha Gamma", "Delta Sigma"
  aliases?: string[];             // Org aliases (e.g., ["Fiji", "Phi Gam"] for Phi Gamma Delta)
  
  // Categorization
  type: OrganizationType;
  targetType: SalesTargetType;
  tags: string[];
  
  // Location
  locationType: LocationType;
  city?: string;
  state?: string;
  universityRef?: string;
  msaRef?: string;
  conference?: string;            // e.g., "SEC", "Big Ten"
  _geoloc?: { lat: number; lng: number };
  
  // Contact summary (from Algolia)
  hasContacts: boolean;
  hasEmail: boolean;
  primaryContactName?: string;
  primaryContactEmail?: string;
  
  // Social
  website?: string;
  hasInstagram?: boolean;
  hasFacebook?: boolean;
  
  // Research quality
  researchQuality?: ResearchQuality;  // 1-5 rating
  
  // Algolia highlight result
  _highlightResult?: Record<string, any>;
}

/**
 * @deprecated Use SalesTarget instead
 * Legacy Organization type for backward compatibility
 */
export interface Organization {
  id: string;
  objectID?: string;
  name: string;
  type?: OrganizationType;
  aliases?: string[];
  details?: {
    contacts?: OrganizationContact[];
    primaryAddress?: OrganizationAddress;
    description?: string;
    memberCount?: number;
    tags?: string[];
  };
  // Algolia highlight result
  _highlightResult?: Record<string, any>;
}

// ============================================================================
// Outreach Types
// ============================================================================

export type OutreachStatus = 'researched' | 'emailed' | 'responded' | 'converted';

export interface SalesOutreach {
  id: string;
  userId: string;
  // Target identification
  salesTargetId: string;          // Composite ID: "{orgId}_{institutionId}"
  organizationId: string;         // Parent org ID
  institutionId: string;          // Institution ID
  // Display info (denormalized for quick display)
  targetName: string;             // Full name: "Alpha Delta Pi - Auburn University"
  organizationName: string;       // Parent org: "Alpha Delta Pi"
  institutionName: string;        // Institution: "Auburn University"
  targetType: SalesTargetType;
  // Contact info collected during research
  contactEmail: string;
  contactName: string;
  contactPosition?: string;
  contactPhone?: string;
  researchGrade: number;          // 1-5 rating
  status: OutreachStatus;
  // Link to the actual contact document in organizations/.../contacts/
  contactId?: string;             // e.g., "contact_1767847836463_xwsyoi4"
  // Email tracking
  emailTemplateId?: string;
  emailSubject?: string;
  emailContent?: string;
  sentAt?: Timestamp;
  trackingId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ============================================================================
// Template Types
// ============================================================================

export type TemplateCategory = 
  | 'general' 
  | 'sorority' 
  | 'fraternity' 
  | 'civic' 
  | 'sports'
  | 'professional'
  | 'follow-up';

export interface SalesTemplate {
  id: string;
  name: string;
  subject: string;
  body: string; // Supports {{variables}}
  category: TemplateCategory;
  isAiGenerated: boolean;
  createdBy: string;
  usageCount: number;
  isGlobal: boolean;       // True = shared team template, False = user's personal template
  starredBy?: string[];    // Array of user IDs who have starred this template
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ============================================================================
// Pack Types
// ============================================================================

/**
 * Pack type can be any string now that pack definitions are dynamic.
 * Common pack types include: random, sec, big-ten, acc, sororities, fraternities, civic
 */
export type PackType = string;

/**
 * Pack definition category for grouping in UI
 */
export type PackCategory = 
  | 'conference' 
  | 'greek' 
  | 'civic' 
  | 'geographic' 
  | 'religious' 
  | 'type' 
  | 'custom';

/**
 * Pack definition from Firestore /pack_definitions/{packId}
 * Configures available pack types with their Algolia filters
 */
export interface PackDefinition {
  id: string;                     // e.g., "sec_sororities"
  name: string;                   // e.g., "SEC Sororities"
  description?: string;           // e.g., "Panhellenic sorority chapters at SEC schools"
  category: PackCategory;
  filter: string | null;          // Algolia filter string, null = no filter (random)
  icon?: string;
  color?: string;
  sortOrder: number;
  isActive: boolean;
  estimatedCount?: number;
  lastCountedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SalesPack {
  id: string; // format: {date}_{userId}
  userId: string;
  date: string; // YYYY-MM-DD
  packType: PackType;
  salesTargetIds: string[];       // New: composite IDs "{orgId}_{institutionId}"
  organizationIds?: string[];     // @deprecated - legacy field for backward compatibility
  completedIds: string[];
  createdAt: Timestamp;
}

// ============================================================================
// Points System
// ============================================================================

export const POINTS = {
  RESEARCH_COMPLETE: 10,
  EMAIL_SENT: 20,
  RESPONSE_RECEIVED: 50,
  MEETING_SCHEDULED: 100,
  CONVERSION: 500,
  STREAK_BONUS_MULTIPLIER: 5, // 5 points per streak day
  // Organization data improvement points
  ORG_UPDATE_BASE: 5,         // Base points for any org update
  ORG_UPDATE_PER_FIELD: 2,    // Additional points per field updated
  ORG_ADD_CONTACT: 10,        // Points for adding contact info
  ORG_VERIFY_DATA: 15,        // Points for verifying existing data
} as const;

// ============================================================================
// Leaderboard Types
// ============================================================================

export interface LeaderboardEntry {
  rank: number;
  uid: string;
  displayName: string;
  photoUrl?: string;
  totalPoints: number;
  currentStreak: number;
}

// ============================================================================
// AI Email Generation Types
// ============================================================================

export interface GenerateEmailRequest {
  organizationId: string;
  organizationName: string;
  organizationType?: OrganizationType;
  contactName?: string;
  templateId?: string;
  customPrompt?: string;
}

export interface GenerateEmailResponse {
  subject: string;
  body: string;
  suggestedTemplateId?: string;
}


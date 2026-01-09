import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  getDocs,
  serverTimestamp,
  Timestamp,
  increment,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import { useAuth } from '@/composables/useAuth';
import type { SalesTemplate, TemplateCategory } from '@/types';

// Default templates
const DEFAULT_TEMPLATES: Omit<SalesTemplate, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'General Introduction',
    subject: 'Empower {{organizationName}} with Shirly',
    body: `Dear {{contactFirstName}},

I hope this message finds you well! My name is {{yourName}}, and I'm reaching out to introduce Shirly—a platform designed to help organizations like {{organizationName}} streamline operations, engage members effectively, and strengthen community impact.

Shirly offers features tailored to organizations like yours:
• Password-Free Login: Simplify and secure member access
• Customizable Directories: Organize member data with ease
• Event Management: Plan and communicate events seamlessly
• Group Management: Foster deeper connections among your members

Would you be available for a brief chat this week to explore how we can help?

Looking forward to connecting!`,
    category: 'general',
    isAiGenerated: false,
    isGlobal: true,
    createdBy: 'system',
    usageCount: 0,
    starredBy: []
  },
  {
    name: 'Follow-up',
    subject: 'Following up - {{organizationName}} + Shirly',
    body: `Hi {{contactFirstName}},

I wanted to follow up on my previous message about Shirly. I understand you're busy, but I believe our platform could really benefit {{organizationName}}.

Would you have 15 minutes for a quick call this week? I'd love to show you how other similar organizations are using Shirly to save time and engage their members more effectively.

Best regards,`,
    category: 'follow-up',
    isAiGenerated: false,
    isGlobal: true,
    createdBy: 'system',
    usageCount: 0,
    starredBy: []
  },
  {
    name: 'Greek Life',
    subject: 'Elevate {{organizationName}} with Modern Chapter Management',
    body: `Dear {{contactFirstName}},

Congratulations on leading {{organizationName}}! Managing a chapter is no small feat, and I'd love to share how Shirly is helping Greek organizations across the country streamline their operations.

Our platform helps chapters with:
• Secure, password-free member login
• Rush and new member management
• Event coordination and attendance tracking
• Alumni engagement tools
• Beautiful, customizable chapter websites

Many chapters are switching to Shirly to modernize their operations while maintaining their traditions. Would you be open to a 15-minute demo?

In sisterhood/brotherhood,`,
    category: 'sorority',
    isAiGenerated: false,
    isGlobal: true,
    createdBy: 'system',
    usageCount: 0,
    starredBy: []
  }
];

export const useTemplatesStore = defineStore('templates', () => {
  // State
  const templates = ref<SalesTemplate[]>([]);
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const hasLoadedDefaults = ref(false);

  // Computed
  const templatesByCategory = computed(() => {
    const grouped: Record<TemplateCategory, SalesTemplate[]> = {
      'general': [],
      'sorority': [],
      'fraternity': [],
      'civic': [],
      'sports': [],
      'professional': [],
      'follow-up': []
    };

    for (const template of templates.value) {
      if (grouped[template.category]) {
        grouped[template.category].push(template);
      }
    }

    return grouped;
  });

  /**
   * Check if a template is starred by the current user
   */
  const isStarredByCurrentUser = (template: SalesTemplate): boolean => {
    const { user } = useAuth();
    if (!user.value) return false;
    return template.starredBy?.includes(user.value.uid) ?? false;
  };

  /**
   * Templates starred by the current user, sorted by usage count
   */
  const starredTemplates = computed(() => {
    const { user } = useAuth();
    if (!user.value) return [];
    return templates.value
      .filter(t => t.starredBy?.includes(user.value!.uid))
      .sort((a, b) => b.usageCount - a.usageCount);
  });

  /**
   * User's personal templates (non-global, created by current user)
   */
  const myTemplates = computed(() => {
    const { user } = useAuth();
    if (!user.value) return [];
    return templates.value
      .filter(t => !t.isGlobal && t.createdBy === user.value!.uid)
      .sort((a, b) => b.usageCount - a.usageCount);
  });

  /**
   * Global/team templates
   */
  const globalTemplates = computed(() => {
    return templates.value
      .filter(t => t.isGlobal)
      .sort((a, b) => b.usageCount - a.usageCount);
  });

  /**
   * Templates sorted for the composer - starred first, then by usage
   */
  const sortedForComposer = computed(() => {
    const { user } = useAuth();
    if (!user.value) return [...templates.value].sort((a, b) => b.usageCount - a.usageCount);
    
    // Sort: starred first, then by usage count
    return [...templates.value].sort((a, b) => {
      const aStarred = a.starredBy?.includes(user.value!.uid) ? 1 : 0;
      const bStarred = b.starredBy?.includes(user.value!.uid) ? 1 : 0;
      
      // Starred templates come first
      if (bStarred !== aStarred) return bStarred - aStarred;
      
      // Then by usage count
      return b.usageCount - a.usageCount;
    });
  });

  // Actions
  async function loadTemplates(): Promise<void> {
    const { user } = useAuth();
    isLoading.value = true;
    error.value = null;

    try {
      const templatesRef = collection(db, 'sales_templates');
      
      // Load all templates without composite query (no index required)
      const snapshot = await getDocs(templatesRef);
      
      console.debug('[TemplatesStore] Firestore returned', snapshot.size, 'templates');

      // If Firestore collection is empty, seed defaults first
      if (snapshot.size === 0 && !hasLoadedDefaults.value) {
        console.debug('[TemplatesStore] Collection empty, seeding defaults...');
        hasLoadedDefaults.value = true;
        await createDefaultTemplates();
        return; // createDefaultTemplates calls loadTemplates again
      }

      const allTemplates = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as SalesTemplate[];

      // Filter and sort locally to avoid index requirements
      const filteredTemplates = allTemplates.filter(template => {
        // Include global templates
        if (template.isGlobal || template.isGlobal === undefined) return true;
        // Include user's personal templates
        if (user.value && template.createdBy === user.value.uid) return true;
        return false;
      });

      // Sort by usageCount descending (local sort)
      templates.value = filteredTemplates.sort((a, b) => 
        (b.usageCount || 0) - (a.usageCount || 0)
      );

      console.debug('[TemplatesStore] Loaded templates:', templates.value.length);
    } catch (err: any) {
      console.error('[TemplatesStore] Load error:', err);
      error.value = err.message || 'Failed to load templates';
      
      // If loading failed but we haven't tried seeding yet, try to seed
      // This can happen if there's a permissions issue on empty collection
      if (!hasLoadedDefaults.value) {
        console.debug('[TemplatesStore] Attempting to seed defaults after load error...');
        hasLoadedDefaults.value = true;
        try {
          await createDefaultTemplates();
        } catch (seedErr) {
          console.error('[TemplatesStore] Seed also failed:', seedErr);
        }
      }
    } finally {
      isLoading.value = false;
    }
  }

  async function createDefaultTemplates(): Promise<void> {
    try {
      const templatesRef = collection(db, 'sales_templates');
      
      for (const template of DEFAULT_TEMPLATES) {
        await addDoc(templatesRef, {
          ...template,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      // Reload templates
      await loadTemplates();
      console.debug('[TemplatesStore] Created default templates');
    } catch (err: any) {
      console.error('[TemplatesStore] Create defaults error:', err);
    }
  }

  async function createTemplate(
    templateData: Omit<SalesTemplate, 'id' | 'createdAt' | 'updatedAt' | 'usageCount' | 'starredBy'>,
    isPersonal: boolean = false
  ): Promise<string> {
    const { user } = useAuth();
    if (!user.value) {
      throw new Error('User not authenticated');
    }

    try {
      const templatesRef = collection(db, 'sales_templates');
      const docRef = await addDoc(templatesRef, {
        ...templateData,
        createdBy: user.value.uid,
        isGlobal: !isPersonal,
        usageCount: 0,
        starredBy: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Reload templates
      await loadTemplates();
      
      console.debug('[TemplatesStore] Created template:', docRef.id);
      return docRef.id;
    } catch (err: any) {
      console.error('[TemplatesStore] Create error:', err);
      throw err;
    }
  }

  /**
   * Star a template for the current user
   */
  async function starTemplate(templateId: string): Promise<void> {
    const { user } = useAuth();
    if (!user.value) {
      throw new Error('User not authenticated');
    }

    try {
      const templateRef = doc(db, 'sales_templates', templateId);
      await updateDoc(templateRef, {
        starredBy: arrayUnion(user.value.uid),
        updatedAt: serverTimestamp()
      });

      // Update local state
      const template = templates.value.find(t => t.id === templateId);
      if (template) {
        if (!template.starredBy) template.starredBy = [];
        if (!template.starredBy.includes(user.value.uid)) {
          template.starredBy.push(user.value.uid);
        }
      }

      console.debug('[TemplatesStore] Starred template:', templateId);
    } catch (err: any) {
      console.error('[TemplatesStore] Star error:', err);
      throw err;
    }
  }

  /**
   * Unstar a template for the current user
   */
  async function unstarTemplate(templateId: string): Promise<void> {
    const { user } = useAuth();
    if (!user.value) {
      throw new Error('User not authenticated');
    }

    try {
      const templateRef = doc(db, 'sales_templates', templateId);
      await updateDoc(templateRef, {
        starredBy: arrayRemove(user.value.uid),
        updatedAt: serverTimestamp()
      });

      // Update local state
      const template = templates.value.find(t => t.id === templateId);
      if (template && template.starredBy) {
        template.starredBy = template.starredBy.filter(uid => uid !== user.value!.uid);
      }

      console.debug('[TemplatesStore] Unstarred template:', templateId);
    } catch (err: any) {
      console.error('[TemplatesStore] Unstar error:', err);
      throw err;
    }
  }

  /**
   * Toggle star state for a template
   */
  async function toggleStar(templateId: string): Promise<void> {
    const template = templates.value.find(t => t.id === templateId);
    if (!template) return;

    if (isStarredByCurrentUser(template)) {
      await unstarTemplate(templateId);
    } else {
      await starTemplate(templateId);
    }
  }

  async function updateTemplate(
    templateId: string,
    updates: Partial<Omit<SalesTemplate, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<void> {
    try {
      const templateRef = doc(db, 'sales_templates', templateId);
      await updateDoc(templateRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });

      // Reload templates
      await loadTemplates();
      
      console.debug('[TemplatesStore] Updated template:', templateId);
    } catch (err: any) {
      console.error('[TemplatesStore] Update error:', err);
      throw err;
    }
  }

  async function deleteTemplate(templateId: string): Promise<void> {
    try {
      const templateRef = doc(db, 'sales_templates', templateId);
      await deleteDoc(templateRef);

      // Remove from local state
      templates.value = templates.value.filter(t => t.id !== templateId);
      
      console.debug('[TemplatesStore] Deleted template:', templateId);
    } catch (err: any) {
      console.error('[TemplatesStore] Delete error:', err);
      throw err;
    }
  }

  async function incrementUsage(templateId: string): Promise<void> {
    try {
      const templateRef = doc(db, 'sales_templates', templateId);
      await updateDoc(templateRef, {
        usageCount: increment(1),
        updatedAt: serverTimestamp()
      });
    } catch (err: any) {
      console.error('[TemplatesStore] Increment usage error:', err);
    }
  }

  function reset(): void {
    templates.value = [];
    isLoading.value = false;
    error.value = null;
  }

  return {
    // State
    templates,
    isLoading,
    error,
    // Computed
    templatesByCategory,
    starredTemplates,
    myTemplates,
    globalTemplates,
    sortedForComposer,
    // Helper functions
    isStarredByCurrentUser,
    // Actions
    loadTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    incrementUsage,
    starTemplate,
    unstarTemplate,
    toggleStar,
    reset
  };
});


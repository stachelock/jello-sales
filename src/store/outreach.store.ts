import { defineStore } from 'pinia';
import { ref } from 'vue';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import { useAuth } from '@/composables/useAuth';
import { useFunctionsStore } from '@/store/functions.store';
import { useSalesUserStore } from '@/store/salesUser.store';
import { institutionContactsService } from '@/services/institution-contacts.service';
import type { SalesOutreach, OutreachStatus, SalesTargetType } from '@/types';

interface SaveResearchParams {
  // Sales target identification
  salesTargetId: string;
  organizationId: string;
  institutionId: string;
  // Display names
  targetName: string;
  organizationName: string;
  institutionName: string;
  targetType: SalesTargetType;
  // Contact info
  contactName: string;
  contactEmail: string;
  contactPosition?: string;
  contactPhone?: string;
  researchGrade: number;
}

interface SendEmailParams extends SaveResearchParams {
  emailSubject: string;
  emailContent: string;
  emailTemplateId?: string;
}

export const useOutreachStore = defineStore('outreach', () => {
  // State
  const recentOutreach = ref<SalesOutreach[]>([]);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  // Actions
  function generateTrackingId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `sales_${timestamp}_${random}`;
  }

  async function saveResearch(params: SaveResearchParams): Promise<string> {
    const { user } = useAuth();
    if (!user.value) {
      throw new Error('User not authenticated');
    }

    isLoading.value = true;
    error.value = null;

    try {
      const trackingId = generateTrackingId();
      
      console.debug('[OutreachStore] saveResearch params:', {
        salesTargetId: params.salesTargetId,
        targetType: params.targetType,
        contactName: params.contactName,
        contactEmail: params.contactEmail,
        researchGrade: params.researchGrade,
      });
      
      // Build outreach data, only including defined values to avoid Firestore errors
      const outreachData: Record<string, unknown> = {
        userId: user.value.uid,
        // Sales target identification
        salesTargetId: params.salesTargetId,
        organizationId: params.organizationId,
        institutionId: params.institutionId,
        // Display names
        targetName: params.targetName,
        organizationName: params.organizationName,
        institutionName: params.institutionName,
        targetType: params.targetType,
        // Contact info
        contactName: params.contactName,
        contactEmail: params.contactEmail,
        researchGrade: params.researchGrade,
        status: 'researched',
        trackingId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      // Add optional fields only if defined (Firestore rejects undefined values)
      if (params.contactPosition) outreachData.contactPosition = params.contactPosition;
      if (params.contactPhone) outreachData.contactPhone = params.contactPhone;

      const outreachRef = collection(db, 'sales_outreach');
      const docRef = await addDoc(outreachRef, outreachData);

      console.debug('[OutreachStore] Saved research:', docRef.id);

      // Also save the contact to the institution's contacts subcollection
      // Path: organizations/{organizationId}/institutions/{institutionId}/contacts/{contactId}
      // This persists the research data for future reference and updates the organization data
      try {
        const savedContact = await institutionContactsService.save(
          params.organizationId,
          params.institutionId,
          {
            name: params.contactName,
            email: params.contactEmail,
            title: params.contactPosition,
            phone: params.contactPhone,
            researchQuality: params.researchGrade as 1 | 2 | 3 | 4 | 5,
            isPrimary: true, // First contact added is primary
          }
        );
        
        // Store the contact ID in the outreach record for future reference
        // This links the two records together so we can update/delete correctly
        if (savedContact?.id) {
          await updateDoc(docRef, { contactId: savedContact.id });
          console.debug('[OutreachStore] Saved contact to:', params.organizationId, '/', params.institutionId, 'contactId:', savedContact.id);
        }
      } catch (contactErr) {
        // Log but don't fail the entire operation if contact save fails
        console.error('[OutreachStore] Failed to save contact to institution:', contactErr);
      }

      return docRef.id;
    } catch (err: any) {
      console.error('[OutreachStore] Save research error:', err);
      error.value = err.message || 'Failed to save research';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function sendEmail(params: SendEmailParams): Promise<string> {
    const { user } = useAuth();
    if (!user.value) {
      throw new Error('User not authenticated');
    }

    isLoading.value = true;
    error.value = null;

    try {
      const trackingId = generateTrackingId();
      const functionsStore = useFunctionsStore();
      
      console.debug('[OutreachStore] sendEmail params:', {
        salesTargetId: params.salesTargetId,
        targetType: params.targetType,
        contactName: params.contactName,
        contactEmail: params.contactEmail,
        researchGrade: params.researchGrade,
        emailSubject: params.emailSubject,
      });
      
      // Build outreach data, only including defined values to avoid Firestore errors
      const outreachData: Record<string, unknown> = {
        userId: user.value.uid,
        // Sales target identification
        salesTargetId: params.salesTargetId,
        organizationId: params.organizationId,
        institutionId: params.institutionId,
        // Display names
        targetName: params.targetName,
        organizationName: params.organizationName,
        institutionName: params.institutionName,
        targetType: params.targetType,
        // Contact info
        contactName: params.contactName,
        contactEmail: params.contactEmail,
        researchGrade: params.researchGrade,
        status: 'emailed',
        emailSubject: params.emailSubject,
        emailContent: params.emailContent,
        sentAt: serverTimestamp(),
        trackingId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      // Add optional fields only if defined (Firestore rejects undefined values)
      if (params.contactPosition) outreachData.contactPosition = params.contactPosition;
      if (params.contactPhone) outreachData.contactPhone = params.contactPhone;
      if (params.emailTemplateId) outreachData.emailTemplateId = params.emailTemplateId;

      const outreachRef = collection(db, 'sales_outreach');
      const docRef = await addDoc(outreachRef, outreachData);

      // Also save the contact to the institution's contacts subcollection
      // Path: organizations/{organizationId}/institutions/{institutionId}/contacts/{contactId}
      let savedContactId: string | undefined;
      try {
        const savedContact = await institutionContactsService.save(
          params.organizationId,
          params.institutionId,
          {
            name: params.contactName,
            email: params.contactEmail,
            title: params.contactPosition,
            phone: params.contactPhone,
            researchQuality: params.researchGrade as 1 | 2 | 3 | 4 | 5,
            isPrimary: true,
          }
        );
        
        // Store the contact ID in the outreach record for future reference
        if (savedContact?.id) {
          savedContactId = savedContact.id;
          await updateDoc(docRef, { contactId: savedContact.id });
          console.debug('[OutreachStore] Saved contact to:', params.organizationId, '/', params.institutionId, 'contactId:', savedContact.id);
        }
      } catch (contactErr) {
        // Log but don't fail the entire operation if contact save fails
        console.error('[OutreachStore] Failed to save contact to institution:', contactErr);
      }

      // Send the email via cloud function
      try {
        const salesUserStore = useSalesUserStore();
        
        await functionsStore.callFunction({
          function_name: 'mailOnCallSendOutboundEmail',
          function_payload: {
            action: 'prospecting',
            to: params.contactEmail,
            subject: params.emailSubject,
            message: params.emailContent,
            html: params.emailContent,
            trackingId,
            salesOutreachId: docRef.id,
            uid: user.value.uid,
            // Personalization for "Brad @ Shirly" display name
            senderName: salesUserStore.salesUser?.displayName?.split(' ')[0] || 'Sales Team',
            senderTitle: salesUserStore.footerSignature?.title || 'Sales @ Shirly',
            senderPhone: salesUserStore.footerSignature?.phone,
            calendlyLink: salesUserStore.footerSignature?.calendlyLink,
            // Prospect context
            prospectEmail: params.contactEmail,
            prospectName: params.contactName,
            // Sales context
            organizationId: params.organizationId,
            institutionId: params.institutionId,
            organizationName: params.organizationName,
            institutionName: params.institutionName,
            domain: 'shir.ly'
          }
        });
      } catch (emailError) {
        console.error('[OutreachStore] Email send failed, but outreach saved:', emailError);
        // Update status to indicate email failed
        await updateDoc(doc(db, 'sales_outreach', docRef.id), {
          status: 'researched', // Downgrade status
          emailError: (emailError as Error).message,
          updatedAt: serverTimestamp()
        });
      }

      console.debug('[OutreachStore] Sent email:', docRef.id);
      return docRef.id;
    } catch (err: any) {
      console.error('[OutreachStore] Send email error:', err);
      error.value = err.message || 'Failed to send email';
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  async function updateStatus(outreachId: string, status: OutreachStatus): Promise<void> {
    try {
      const outreachRef = doc(db, 'sales_outreach', outreachId);
      await updateDoc(outreachRef, {
        status,
        updatedAt: serverTimestamp()
      });
      console.debug('[OutreachStore] Updated status:', outreachId, status);
    } catch (err: any) {
      console.error('[OutreachStore] Update status error:', err);
      throw err;
    }
  }

  async function loadRecentOutreach(limitCount: number = 20): Promise<void> {
    const { user } = useAuth();
    if (!user.value) return;

    isLoading.value = true;

    try {
      const outreachRef = collection(db, 'sales_outreach');
      const q = query(
        outreachRef,
        where('userId', '==', user.value.uid),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      const snapshot = await getDocs(q);
      recentOutreach.value = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as SalesOutreach[];

      console.debug('[OutreachStore] Loaded recent outreach:', recentOutreach.value.length);
    } catch (err: any) {
      console.error('[OutreachStore] Load recent error:', err);
      error.value = err.message || 'Failed to load recent outreach';
    } finally {
      isLoading.value = false;
    }
  }

  function reset(): void {
    recentOutreach.value = [];
    isLoading.value = false;
    error.value = null;
  }

  return {
    // State
    recentOutreach,
    isLoading,
    error,
    // Actions
    saveResearch,
    sendEmail,
    updateStatus,
    loadRecentOutreach,
    reset
  };
});


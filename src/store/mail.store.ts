/**
 * Mail Store
 * 
 * Manages sales email threads with shared inbox functionality.
 * Supports "My Mail" (personal) and "Team Mail" (all threads) views.
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  limit,
  getDocs,
  doc,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  type Unsubscribe
} from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import { useAuth } from '@/composables/useAuth';
import { useFunctionsStore } from '@/store/functions.store';
import { useSalesUserStore } from '@/store/salesUser.store';
import type { Timestamp } from 'firebase/firestore';

// ============================================================================
// Types
// ============================================================================

export type SalesMailThreadStatus = 'sent' | 'awaiting_reply' | 'replied' | 'closed';

export interface SalesMailThread {
  threadId: string;
  ownerId: string;
  ownerName: string;
  ownerDisplayName: string;
  prospectEmail: string;
  prospectName?: string;
  salesOutreachId?: string;
  organizationId?: string;
  institutionId?: string;
  organizationName?: string;
  institutionName?: string;
  subject: string;
  lastMessageAt: Timestamp;
  lastMessagePreview: string;
  lastMessageBy: string;
  messageCount: number;
  status: SalesMailThreadStatus;
  hasUnread: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SalesMailMessage {
  id: string;
  messageId: string;
  type: 'outbound' | 'inbound';
  sentBy?: string;
  sentByName?: string;
  from: string;
  fromEmail: string;
  to: string[];
  cc?: string[];
  replyTo?: string;
  subject: string;
  body: string;
  html?: string;
  inReplyTo?: string;
  references?: string[];
  trackingId?: string;
  createdAt: Timestamp;
  sentAt?: Timestamp;
  read: boolean;
  readAt?: Timestamp;
}

export type ViewMode = 'my' | 'team';

// ============================================================================
// Store
// ============================================================================

export const useMailStore = defineStore('mail', () => {
  // State
  const threads = ref<SalesMailThread[]>([]);
  const currentThread = ref<SalesMailThread | null>(null);
  const messages = ref<SalesMailMessage[]>([]);
  const viewMode = ref<ViewMode>('my');
  const isLoading = ref(false);
  const isLoadingMessages = ref(false);
  const error = ref<string | null>(null);
  
  // Subscriptions
  let threadsUnsubscribe: Unsubscribe | null = null;
  let messagesUnsubscribe: Unsubscribe | null = null;

  // Computed
  const unreadCount = computed(() => {
    const { user } = useAuth();
    if (!user.value) return 0;
    
    // Count threads owned by current user that have unread messages
    return threads.value.filter(t => 
      t.ownerId === user.value!.uid && t.hasUnread
    ).length;
  });

  const myThreads = computed(() => {
    const { user } = useAuth();
    if (!user.value) return [];
    return threads.value.filter(t => t.ownerId === user.value!.uid);
  });

  const teamThreads = computed(() => {
    return threads.value;
  });

  const displayThreads = computed(() => {
    return viewMode.value === 'my' ? myThreads.value : teamThreads.value;
  });

  // Actions

  /**
   * Set the view mode (my vs team)
   */
  function setViewMode(mode: ViewMode): void {
    viewMode.value = mode;
  }

  /**
   * Load threads (with real-time subscription)
   */
  async function loadThreads(): Promise<void> {
    const { user } = useAuth();
    if (!user.value) return;

    isLoading.value = true;
    error.value = null;

    try {
      // Unsubscribe from previous listener
      if (threadsUnsubscribe) {
        threadsUnsubscribe();
      }

      const threadsRef = collection(db, 'sales_mail_threads');
      
      // For now, load all threads (team view)
      // The computed properties will filter for my vs team
      const q = query(
        threadsRef,
        orderBy('lastMessageAt', 'desc'),
        limit(100)
      );

      // Set up real-time listener
      threadsUnsubscribe = onSnapshot(q, (snapshot) => {
        threads.value = snapshot.docs.map(doc => ({
          ...doc.data(),
          threadId: doc.id,
        })) as SalesMailThread[];
        
        console.debug('[MailStore] Threads updated:', threads.value.length);
        isLoading.value = false;
      }, (err) => {
        console.error('[MailStore] Threads listener error:', err);
        error.value = err.message || 'Failed to load threads';
        isLoading.value = false;
      });

    } catch (err: any) {
      console.error('[MailStore] Load threads error:', err);
      error.value = err.message || 'Failed to load threads';
      isLoading.value = false;
    }
  }

  /**
   * Load my threads only (optimized query)
   */
  async function loadMyThreads(): Promise<void> {
    const { user } = useAuth();
    if (!user.value) return;

    isLoading.value = true;
    error.value = null;

    try {
      const threadsRef = collection(db, 'sales_mail_threads');
      const q = query(
        threadsRef,
        where('ownerId', '==', user.value.uid),
        orderBy('lastMessageAt', 'desc'),
        limit(50)
      );

      const snapshot = await getDocs(q);
      const myThreadsData = snapshot.docs.map(doc => ({
        ...doc.data(),
        threadId: doc.id,
      })) as SalesMailThread[];

      // Merge with existing threads (don't overwrite team threads)
      const existingTeamThreads = threads.value.filter(t => t.ownerId !== user.value!.uid);
      threads.value = [...myThreadsData, ...existingTeamThreads].sort(
        (a, b) => b.lastMessageAt.toMillis() - a.lastMessageAt.toMillis()
      );

      console.debug('[MailStore] Loaded my threads:', myThreadsData.length);
    } catch (err: any) {
      console.error('[MailStore] Load my threads error:', err);
      error.value = err.message || 'Failed to load threads';
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Load a specific thread and its messages
   */
  async function loadThread(threadId: string): Promise<void> {
    isLoadingMessages.value = true;
    error.value = null;

    try {
      // Unsubscribe from previous messages listener
      if (messagesUnsubscribe) {
        messagesUnsubscribe();
      }

      // Find thread in existing list or fetch it
      let thread = threads.value.find(t => t.threadId === threadId);
      
      if (!thread) {
        // Fetch thread from Firestore
        const threadsRef = collection(db, 'sales_mail_threads');
        const q = query(threadsRef, where('threadId', '==', threadId), limit(1));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          thread = {
            ...snapshot.docs[0].data(),
            threadId: snapshot.docs[0].id,
          } as SalesMailThread;
        }
      }

      if (!thread) {
        throw new Error('Thread not found');
      }

      currentThread.value = thread;

      // Load messages with real-time listener
      const messagesRef = collection(db, `sales_mail_threads/${threadId}/messages`);
      const messagesQuery = query(messagesRef, orderBy('createdAt', 'asc'));

      messagesUnsubscribe = onSnapshot(messagesQuery, (snapshot) => {
        messages.value = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id,
        })) as SalesMailMessage[];
        
        console.debug('[MailStore] Messages updated:', messages.value.length);
        isLoadingMessages.value = false;
      }, (err) => {
        console.error('[MailStore] Messages listener error:', err);
        error.value = err.message || 'Failed to load messages';
        isLoadingMessages.value = false;
      });

      // Mark thread as read if it belongs to current user
      const { user } = useAuth();
      if (user.value && thread.ownerId === user.value.uid && thread.hasUnread) {
        await markAsRead(threadId);
      }

    } catch (err: any) {
      console.error('[MailStore] Load thread error:', err);
      error.value = err.message || 'Failed to load thread';
      isLoadingMessages.value = false;
    }
  }

  /**
   * Mark a thread as read
   */
  async function markAsRead(threadId: string): Promise<void> {
    try {
      const threadRef = doc(db, 'sales_mail_threads', threadId);
      await updateDoc(threadRef, {
        hasUnread: false,
        updatedAt: serverTimestamp()
      });

      // Update local state
      const thread = threads.value.find(t => t.threadId === threadId);
      if (thread) {
        thread.hasUnread = false;
      }
      if (currentThread.value?.threadId === threadId) {
        currentThread.value.hasUnread = false;
      }

      console.debug('[MailStore] Marked thread as read:', threadId);
    } catch (err: any) {
      console.error('[MailStore] Mark as read error:', err);
    }
  }

  /**
   * Send a reply to the current thread
   */
  async function sendReply(threadId: string, message: string): Promise<void> {
    const { user } = useAuth();
    if (!user.value) {
      throw new Error('User not authenticated');
    }

    const thread = currentThread.value;
    if (!thread) {
      throw new Error('No thread selected');
    }

    const salesUserStore = useSalesUserStore();
    const functionsStore = useFunctionsStore();

    try {
      // Call the prospecting mail function with reply context
      await functionsStore.callFunction({
        function_name: 'mailOnCallSendOutboundEmail',
        function_payload: {
          action: 'prospecting',
          to: thread.prospectEmail,
          subject: `Re: ${thread.subject}`,
          message,
          html: message,
          uid: user.value.uid,
          senderName: salesUserStore.salesUser?.displayName || 'Sales Team',
          senderTitle: salesUserStore.footerSignature?.title,
          senderPhone: salesUserStore.footerSignature?.phone,
          calendlyLink: salesUserStore.footerSignature?.calendlyLink,
          prospectEmail: thread.prospectEmail,
          prospectName: thread.prospectName,
          salesOutreachId: thread.salesOutreachId,
          organizationId: thread.organizationId,
          institutionId: thread.institutionId,
          organizationName: thread.organizationName,
          institutionName: thread.institutionName,
          // Reply context
          threadId,
          inReplyTo: messages.value[messages.value.length - 1]?.messageId,
          domain: 'shir.ly'
        }
      });

      console.debug('[MailStore] Reply sent to thread:', threadId);
    } catch (err: any) {
      console.error('[MailStore] Send reply error:', err);
      throw err;
    }
  }

  /**
   * Update thread status
   */
  async function updateThreadStatus(threadId: string, status: SalesMailThreadStatus): Promise<void> {
    try {
      const threadRef = doc(db, 'sales_mail_threads', threadId);
      await updateDoc(threadRef, {
        status,
        updatedAt: serverTimestamp()
      });

      // Update local state
      const thread = threads.value.find(t => t.threadId === threadId);
      if (thread) {
        thread.status = status;
      }
      if (currentThread.value?.threadId === threadId) {
        currentThread.value.status = status;
      }

      console.debug('[MailStore] Updated thread status:', threadId, status);
    } catch (err: any) {
      console.error('[MailStore] Update status error:', err);
      throw err;
    }
  }

  /**
   * Clean up subscriptions
   */
  function cleanup(): void {
    if (threadsUnsubscribe) {
      threadsUnsubscribe();
      threadsUnsubscribe = null;
    }
    if (messagesUnsubscribe) {
      messagesUnsubscribe();
      messagesUnsubscribe = null;
    }
  }

  /**
   * Reset store state
   */
  function reset(): void {
    cleanup();
    threads.value = [];
    currentThread.value = null;
    messages.value = [];
    viewMode.value = 'my';
    isLoading.value = false;
    isLoadingMessages.value = false;
    error.value = null;
  }

  return {
    // State
    threads,
    currentThread,
    messages,
    viewMode,
    isLoading,
    isLoadingMessages,
    error,
    
    // Computed
    unreadCount,
    myThreads,
    teamThreads,
    displayThreads,
    
    // Actions
    setViewMode,
    loadThreads,
    loadMyThreads,
    loadThread,
    markAsRead,
    sendReply,
    updateThreadStatus,
    cleanup,
    reset,
  };
});


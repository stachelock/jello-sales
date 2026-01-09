import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import { useAuth } from '@/composables/useAuth';
import type { SalesUser, FooterSignature, POINTS } from '@/types';

export const useSalesUserStore = defineStore('salesUser', () => {
  // State
  const salesUser = ref<SalesUser | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  // Computed
  const currentStreak = computed(() => salesUser.value?.currentStreak || 0);
  const totalPoints = computed(() => salesUser.value?.totalPoints || 0);
  const footerSignature = computed(() => salesUser.value?.footerSignature);

  // Actions
  async function loadSalesUser(): Promise<void> {
    const { user } = useAuth();
    if (!user.value) {
      console.warn('[SalesUserStore] No authenticated user');
      return;
    }

    isLoading.value = true;
    error.value = null;

    try {
      const userRef = doc(db, 'sales_users', user.value.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        salesUser.value = { uid: user.value.uid, ...userSnap.data() } as SalesUser;
        console.debug('[SalesUserStore] Loaded sales user:', salesUser.value.displayName);
      } else {
        // Create new sales user profile
        const displayName = user.value.displayName || user.value.email?.split('@')[0] || 'Sales Rep';
        const userEmail = user.value.email || '';
        
        const newUser: Partial<SalesUser> = {
          displayName,
          email: userEmail,
          photoUrl: user.value.photoURL || undefined,
          currentStreak: 0,
          longestStreak: 0,
          totalPoints: 0,
          totalContacts: 0,
          totalEmailsSent: 0,
          lastActiveDate: null,
          dailyPacksCompleted: 0,
          // Auto-populate signature for new users so they can send emails immediately
          footerSignature: {
            name: displayName,
            title: 'Sales @ Shirly',
            email: 'sales@shir.ly',
            phone: '',
            calendlyLink: ''
          },
          createdAt: serverTimestamp() as unknown as Timestamp,
          updatedAt: serverTimestamp() as unknown as Timestamp,
        };

        await setDoc(userRef, newUser);
        salesUser.value = { uid: user.value.uid, ...newUser } as SalesUser;
        console.debug('[SalesUserStore] Created new sales user:', salesUser.value.displayName);
      }
    } catch (err: any) {
      console.error('[SalesUserStore] Load error:', err);
      error.value = err.message || 'Failed to load sales user';
    } finally {
      isLoading.value = false;
    }
  }

  async function updateStreak(): Promise<void> {
    if (!salesUser.value) return;

    const today = new Date().toISOString().split('T')[0];
    const lastActive = salesUser.value.lastActiveDate?.toDate?.()?.toISOString().split('T')[0];

    let newStreak = salesUser.value.currentStreak;

    if (!lastActive) {
      // First activity
      newStreak = 1;
    } else if (lastActive === today) {
      // Already active today, no change
      return;
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastActive === yesterdayStr) {
        // Streak continues
        newStreak = salesUser.value.currentStreak + 1;
      } else {
        // Streak broken, start fresh
        newStreak = 1;
      }
    }

    const longestStreak = Math.max(newStreak, salesUser.value.longestStreak);

    try {
      const userRef = doc(db, 'sales_users', salesUser.value.uid);
      await updateDoc(userRef, {
        currentStreak: newStreak,
        longestStreak,
        lastActiveDate: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      salesUser.value = {
        ...salesUser.value,
        currentStreak: newStreak,
        longestStreak
      };

      console.debug('[SalesUserStore] Updated streak:', newStreak);
    } catch (err: any) {
      console.error('[SalesUserStore] Streak update error:', err);
    }
  }

  async function addPoints(points: number): Promise<void> {
    if (!salesUser.value) return;

    // Add streak bonus
    const streakBonus = salesUser.value.currentStreak * 5; // POINTS.STREAK_BONUS_MULTIPLIER
    const totalToAdd = points + streakBonus;

    try {
      const userRef = doc(db, 'sales_users', salesUser.value.uid);
      const newTotal = salesUser.value.totalPoints + totalToAdd;
      
      await updateDoc(userRef, {
        totalPoints: newTotal,
        updatedAt: serverTimestamp()
      });

      salesUser.value = {
        ...salesUser.value,
        totalPoints: newTotal
      };

      console.debug('[SalesUserStore] Added points:', totalToAdd, '(base:', points, ', streak bonus:', streakBonus, ')');
    } catch (err: any) {
      console.error('[SalesUserStore] Add points error:', err);
    }
  }

  async function incrementContacts(): Promise<void> {
    if (!salesUser.value) return;

    try {
      const userRef = doc(db, 'sales_users', salesUser.value.uid);
      const newTotal = salesUser.value.totalContacts + 1;
      
      await updateDoc(userRef, {
        totalContacts: newTotal,
        updatedAt: serverTimestamp()
      });

      salesUser.value = {
        ...salesUser.value,
        totalContacts: newTotal
      };
    } catch (err: any) {
      console.error('[SalesUserStore] Increment contacts error:', err);
    }
  }

  async function incrementEmailsSent(): Promise<void> {
    if (!salesUser.value) return;

    try {
      const userRef = doc(db, 'sales_users', salesUser.value.uid);
      const newTotal = salesUser.value.totalEmailsSent + 1;
      
      await updateDoc(userRef, {
        totalEmailsSent: newTotal,
        updatedAt: serverTimestamp()
      });

      salesUser.value = {
        ...salesUser.value,
        totalEmailsSent: newTotal
      };
    } catch (err: any) {
      console.error('[SalesUserStore] Increment emails error:', err);
    }
  }

  async function updateFooterSignature(signature: FooterSignature): Promise<void> {
    if (!salesUser.value) return;

    try {
      const userRef = doc(db, 'sales_users', salesUser.value.uid);
      
      await updateDoc(userRef, {
        footerSignature: signature,
        updatedAt: serverTimestamp()
      });

      salesUser.value = {
        ...salesUser.value,
        footerSignature: signature
      };

      console.debug('[SalesUserStore] Updated footer signature');
    } catch (err: any) {
      console.error('[SalesUserStore] Footer update error:', err);
    }
  }

  function reset(): void {
    salesUser.value = null;
    isLoading.value = false;
    error.value = null;
  }

  return {
    // State
    salesUser,
    isLoading,
    error,
    // Computed
    currentStreak,
    totalPoints,
    footerSignature,
    // Actions
    loadSalesUser,
    updateStreak,
    addPoints,
    incrementContacts,
    incrementEmailsSent,
    updateFooterSignature,
    reset
  };
});


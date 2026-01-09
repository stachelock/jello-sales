<template>
  <div v-if="isDev" class="fixed bottom-20 right-4 z-50">
    <!-- Floating Dev Button -->
    <button
      @click="toggleMenu"
      class="relative w-12 h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-lg transition-all duration-200 flex items-center justify-center group"
      :class="{ 'ring-2 ring-rose-400 ring-offset-2': isOpen }"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
      <span class="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-pulse" />
    </button>

    <!-- Menu Popup -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-2 scale-95"
    >
      <div
        v-if="isOpen"
        class="absolute bottom-16 right-0 w-72 bg-zinc-900 rounded-xl shadow-2xl border border-zinc-700 overflow-hidden"
      >
        <!-- Header -->
        <div class="px-4 py-3 bg-zinc-800 border-b border-zinc-700">
          <div class="flex items-center gap-2">
            <span class="text-rose-400 font-mono text-xs tracking-wider">DEV TOOLS</span>
            <span class="px-2 py-0.5 bg-rose-600 text-white text-xs rounded-full font-medium">Test Mode</span>
          </div>
          <p class="text-zinc-400 text-xs mt-1">Clear test data for current user</p>
        </div>

        <!-- Actions -->
        <div class="p-2 space-y-1">
          <button
            @click="clearMail"
            :disabled="isLoading"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-zinc-800 transition-colors group"
          >
            <div class="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div class="flex-1">
              <p class="text-zinc-200 text-sm font-medium group-hover:text-white">Clear Mail Threads</p>
              <p class="text-zinc-500 text-xs">Delete all email conversations</p>
            </div>
            <span v-if="mailCount > 0" class="text-xs text-zinc-500">{{ mailCount }}</span>
          </button>

          <button
            @click="clearOutreach"
            :disabled="isLoading"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-zinc-800 transition-colors group"
          >
            <div class="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div class="flex-1">
              <p class="text-zinc-200 text-sm font-medium group-hover:text-white">Clear Contacts & Outreach</p>
              <p class="text-zinc-500 text-xs">Delete saved contacts and research</p>
            </div>
            <span v-if="outreachCount > 0" class="text-xs text-zinc-500">{{ outreachCount }}</span>
          </button>

          <button
            @click="clearPacks"
            :disabled="isLoading"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-zinc-800 transition-colors group"
          >
            <div class="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div class="flex-1">
              <p class="text-zinc-200 text-sm font-medium group-hover:text-white">Clear Packs</p>
              <p class="text-zinc-500 text-xs">Delete daily packs</p>
            </div>
            <span v-if="packCount > 0" class="text-xs text-zinc-500">{{ packCount }}</span>
          </button>

          <button
            @click="resetStats"
            :disabled="isLoading"
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-zinc-800 transition-colors group"
          >
            <div class="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div class="flex-1">
              <p class="text-zinc-200 text-sm font-medium group-hover:text-white">Reset Points & Stats</p>
              <p class="text-zinc-500 text-xs">Zero out points, streak, counters</p>
            </div>
            <span v-if="currentPoints > 0" class="text-xs text-zinc-500">{{ currentPoints }} pts</span>
          </button>
        </div>

        <!-- Divider -->
        <div class="border-t border-zinc-700" />

        <!-- Clear All -->
        <div class="p-2">
          <button
            @click="clearAll"
            :disabled="isLoading"
            class="w-full flex items-center justify-center gap-2 px-3 py-3 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors font-medium text-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Clear All Test Data</span>
          </button>
        </div>

        <!-- Loading Overlay -->
        <Transition
          enter-active-class="transition duration-150"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition duration-150"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="isLoading"
            class="absolute inset-0 bg-zinc-900/90 flex items-center justify-center"
          >
            <div class="flex flex-col items-center gap-2">
              <div class="w-6 h-6 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
              <span class="text-zinc-400 text-xs">{{ loadingMessage }}</span>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>

    <!-- Backdrop -->
    <div
      v-if="isOpen"
      class="fixed inset-0 -z-10"
      @click="isOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  deleteDoc, 
  doc, 
  updateDoc,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '@/firebase/firestore';
import { useAuth } from '@/composables/useAuth';
import { useSalesUserStore } from '@/store/salesUser.store';
import { useMailStore } from '@/store/mail.store';
import { useContactsStore } from '@/store/contacts.store';
import { usePackStore } from '@/store/pack.store';

// Only show in dev mode
const isDev = import.meta.env.DEV;

const { user } = useAuth();
const salesUserStore = useSalesUserStore();
const mailStore = useMailStore();
const contactsStore = useContactsStore();
const packStore = usePackStore();

// State
const isOpen = ref(false);
const isLoading = ref(false);
const loadingMessage = ref('');

// Counts
const mailCount = ref(0);
const outreachCount = ref(0);
const packCount = ref(0);

const currentPoints = computed(() => salesUserStore.totalPoints);

// Toggle menu
function toggleMenu() {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    loadCounts();
  }
}

// Load counts
async function loadCounts() {
  if (!user.value) return;

  try {
    // Count mail threads
    const mailQuery = query(
      collection(db, 'sales_mail_threads'),
      where('ownerId', '==', user.value.uid)
    );
    const mailSnap = await getDocs(mailQuery);
    mailCount.value = mailSnap.size;

    // Count outreach records
    const outreachQuery = query(
      collection(db, 'sales_outreach'),
      where('userId', '==', user.value.uid)
    );
    const outreachSnap = await getDocs(outreachQuery);
    outreachCount.value = outreachSnap.size;

    // Count packs
    const packQuery = query(
      collection(db, 'sales_packs'),
      where('userId', '==', user.value.uid)
    );
    const packSnap = await getDocs(packQuery);
    packCount.value = packSnap.size;
  } catch (err) {
    console.error('[DevTools] Load counts error:', err);
  }
}

// Clear mail threads
async function clearMail() {
  if (!user.value) return;
  
  isLoading.value = true;
  loadingMessage.value = 'Clearing mail threads...';

  try {
    const mailQuery = query(
      collection(db, 'sales_mail_threads'),
      where('ownerId', '==', user.value.uid)
    );
    const mailSnap = await getDocs(mailQuery);

    // Delete in batches
    const batch = writeBatch(db);
    let deleteCount = 0;

    for (const docSnapshot of mailSnap.docs) {
      // First, delete messages subcollection
      const messagesRef = collection(db, `sales_mail_threads/${docSnapshot.id}/messages`);
      const messagesSnap = await getDocs(messagesRef);
      messagesSnap.docs.forEach(msgDoc => {
        batch.delete(msgDoc.ref);
      });
      
      // Then delete the thread
      batch.delete(docSnapshot.ref);
      deleteCount++;
    }

    await batch.commit();
    console.debug('[DevTools] Cleared', deleteCount, 'mail threads');
    
    // Reset mail store
    mailStore.reset();
    mailCount.value = 0;
  } catch (err) {
    console.error('[DevTools] Clear mail error:', err);
  } finally {
    isLoading.value = false;
  }
}

// Clear outreach/contacts
async function clearOutreach() {
  if (!user.value) return;
  
  isLoading.value = true;
  loadingMessage.value = 'Clearing contacts...';

  try {
    const outreachQuery = query(
      collection(db, 'sales_outreach'),
      where('userId', '==', user.value.uid)
    );
    const outreachSnap = await getDocs(outreachQuery);

    // Delete in batches
    const batch = writeBatch(db);
    outreachSnap.docs.forEach(docSnapshot => {
      batch.delete(docSnapshot.ref);
    });

    await batch.commit();
    console.debug('[DevTools] Cleared', outreachSnap.size, 'outreach records');
    
    // Reset contacts store
    contactsStore.reset();
    outreachCount.value = 0;
  } catch (err) {
    console.error('[DevTools] Clear outreach error:', err);
  } finally {
    isLoading.value = false;
  }
}

// Clear packs
async function clearPacks() {
  if (!user.value) return;
  
  isLoading.value = true;
  loadingMessage.value = 'Clearing packs...';

  try {
    const packQuery = query(
      collection(db, 'sales_packs'),
      where('userId', '==', user.value.uid)
    );
    const packSnap = await getDocs(packQuery);

    // Delete in batches
    const batch = writeBatch(db);
    packSnap.docs.forEach(docSnapshot => {
      batch.delete(docSnapshot.ref);
    });

    await batch.commit();
    console.debug('[DevTools] Cleared', packSnap.size, 'packs');
    
    // Reset pack store
    packStore.reset();
    packCount.value = 0;
  } catch (err) {
    console.error('[DevTools] Clear packs error:', err);
  } finally {
    isLoading.value = false;
  }
}

// Reset stats
async function resetStats() {
  if (!user.value) return;
  
  isLoading.value = true;
  loadingMessage.value = 'Resetting stats...';

  try {
    const userRef = doc(db, 'sales_users', user.value.uid);
    await updateDoc(userRef, {
      totalPoints: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalContacts: 0,
      totalEmailsSent: 0,
      dailyPacksCompleted: 0,
      lastActiveDate: null,
      updatedAt: serverTimestamp()
    });

    console.debug('[DevTools] Reset user stats');
    
    // Reload sales user
    await salesUserStore.loadSalesUser();
  } catch (err) {
    console.error('[DevTools] Reset stats error:', err);
  } finally {
    isLoading.value = false;
  }
}

// Clear all
async function clearAll() {
  if (!user.value) return;
  
  isLoading.value = true;
  loadingMessage.value = 'Clearing all data...';

  try {
    await clearMail();
    await clearOutreach();
    await clearPacks();
    await resetStats();
    
    console.debug('[DevTools] Cleared all test data');
    
    // Close menu after clearing
    setTimeout(() => {
      isOpen.value = false;
    }, 500);
  } catch (err) {
    console.error('[DevTools] Clear all error:', err);
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  if (isDev) {
    console.debug('[DevTools] Dev tools enabled');
  }
});
</script>


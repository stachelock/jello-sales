<template>
  <PageLayout title="Daily Pack">
    <template #header-actions>
      <span 
        v-if="currentStreak > 0"
        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-sales-fire text-white whitespace-nowrap"
      >
        <FireIcon class="h-3 w-3 flex-shrink-0" />
        {{ currentStreak }}
      </span>
      <span class="points-badge">
        {{ formatPoints(totalPoints) }} pts
      </span>
    </template>
      <!-- Loading state -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center py-16">
        <UiLoading size="xl" theme="primary" />
        <p class="mt-4 text-gray-600">Loading your pack...</p>
      </div>

      <!-- Error state - no sales targets available -->
      <div v-else-if="packError" class="flex flex-col items-center justify-center py-16 text-center">
        <div class="w-20 h-20 mx-auto mb-4 bg-amber-100 rounded-full flex items-center justify-center">
          <ExclamationTriangleIcon class="h-10 w-10 text-amber-600" />
        </div>
        <h2 class="text-xl font-bold text-gray-900 mb-2">No Packs Available</h2>
        <p class="text-gray-600 mb-6 max-w-xs">
          {{ packError }}
        </p>
        <div class="space-y-3">
          <UiButton
            label="Try Again"
            theme="primary"
            expanded
            @button-click="retryLoadPack"
          />
          <p class="text-sm text-gray-500">
            If this persists, contact your administrator to ensure sales targets are configured.
          </p>
        </div>
      </div>

      <!-- Pack selector (no pack yet) -->
      <div v-else-if="!currentPack && !showResearch && !showComposer">
        <PackSelector 
          :loading="isCreatingPack"
          @select="handlePackSelect"
        />
      </div>

      <!-- Pack exists but has no sales targets (failed to load or empty) -->
      <div v-else-if="currentPack && (!salesTargets || salesTargets.length === 0) && !showResearch && !showComposer" class="flex flex-col items-center justify-center py-16 text-center">
        <div class="w-20 h-20 mx-auto mb-4 bg-amber-100 rounded-full flex items-center justify-center">
          <ExclamationTriangleIcon class="h-10 w-10 text-amber-600" />
        </div>
        <h2 class="text-xl font-bold text-gray-900 mb-2">No Sales Targets Found</h2>
        <p class="text-gray-600 mb-6 max-w-xs">
          Your pack was created but the sales targets couldn't be loaded. This may be a temporary issue.
        </p>
        <div class="space-y-3">
          <UiButton
            label="Refresh Pack"
            theme="primary"
            size="lg"
            @button-click="retryLoadPack"
          />
          <UiButton
            label="Start Fresh"
            theme="ghost"
            size="lg"
            @button-click="startNewPack"
          />
        </div>
      </div>

      <!-- Pack view -->
      <div v-else-if="currentPack && currentSalesTarget && !showResearch && !showComposer">
        <!-- Progress bar -->
        <PackProgress 
          :progress="progress"
          :completed-count="completedCount"
          :total-count="totalCount"
          :pack-type="currentPack.packType"
          class="mb-4"
          @change-pack="showChangePackConfirm = true"
        />

        <!-- Sales Target card -->
        <SalesTargetCard 
          :sales-target="currentSalesTarget"
          :is-completed="isCurrentCompleted"
          @edit="openEditModal"
        >
          <template #actions>
            <div class="flex gap-2">
              <UiButton
                label="Research"
                theme="light"
                size="sm"
                @button-click="openResearchForm"
              />
              <UiButton
                v-if="hasContactEmail"
                label="Send Email"
                theme="primary"
                size="sm"
                :icon="EnvelopeIcon"
                @button-click="openEmailComposer"
              />
              <UiButton
                label="Skip"
                theme="ghost"
                size="sm"
                @button-click="handleSkip"
              />
            </div>
          </template>
        </SalesTargetCard>

        <!-- Navigation dots -->
        <div class="flex justify-center gap-1.5 mt-4">
          <button
            v-for="(target, index) in salesTargets"
            :key="target.id"
            @click="goToSalesTarget(index)"
            class="w-2.5 h-2.5 rounded-full transition-colors"
            :class="[
              index === currentIndex 
                ? 'bg-jello-600' 
                : completedIds.includes(target.id)
                  ? 'bg-sales-success'
                  : 'bg-gray-300 hover:bg-gray-400'
            ]"
          />
        </div>

        <!-- Navigation arrows -->
        <div class="flex justify-between mt-4">
          <UiButton
            theme="ghost"
            size="sm"
            :icon="ChevronLeftIcon"
            :disabled="currentIndex === 0"
            @button-click="previousSalesTarget"
          />
          <UiButton
            theme="ghost"
            size="sm"
            :icon="ChevronRightIcon"
            :disabled="currentIndex === salesTargets.length - 1"
            @button-click="nextSalesTarget"
          />
        </div>
      </div>

      <!-- Research form -->
      <div v-else-if="showResearch && currentSalesTarget">
        <div class="mb-4">
          <button 
            @click="showResearch = false"
            class="flex items-center text-gray-600 hover:text-gray-900"
          >
            <ChevronLeftIcon class="h-5 w-5 mr-1" />
            Back to {{ currentSalesTarget.name }}
          </button>
        </div>
        
        <ResearchForm
          :initial-data="getInitialResearchData()"
          :is-submitting="isSavingResearch"
          @submit="handleResearchSubmit"
          @skip="showResearch = false"
        />
      </div>

      <!-- Email composer -->
      <div v-else-if="showComposer && currentSalesTarget">
        <div class="mb-4">
          <button 
            @click="showComposer = false"
            class="flex items-center text-gray-600 hover:text-gray-900"
          >
            <ChevronLeftIcon class="h-5 w-5 mr-1" />
            Back to {{ currentSalesTarget.name }}
          </button>
        </div>
        
        <EmailComposer
          :sales-target="currentSalesTarget"
          :contact-email="currentContactEmail"
          :contact-name="currentContactName"
          :is-sending="isSendingEmail"
          @send="handleSendEmail"
          @cancel="showComposer = false"
        />
      </div>

      <!-- Pack complete -->
      <div v-else-if="isPackComplete" class="text-center py-16">
        <div class="w-20 h-20 mx-auto mb-4 bg-sales-success rounded-full flex items-center justify-center">
          <CheckIcon class="h-10 w-10 text-white" />
        </div>
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Pack Complete!</h2>
        <p class="text-gray-600 mb-6">
          Great work! You've completed today's pack.
        </p>
        <UiButton
          label="Start New Pack"
          theme="primary"
          size="lg"
          @button-click="startNewPack"
        />
      </div>

    <!-- Organization Edit Modal -->
    <OrganizationEditModal
      :open="showEditModal"
      :sales-target="editingSalesTarget"
      @close="closeEditModal"
      @saved="handleOrganizationSaved"
    />

    <!-- Change Pack Confirmation Modal -->
    <Teleport to="body">
      <Transition name="modal">
        <div 
          v-if="showChangePackConfirm" 
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <!-- Backdrop -->
          <div 
            class="absolute inset-0 bg-gray-900/60 backdrop-blur-sm"
            @click="showChangePackConfirm = false"
          />
          
          <!-- Modal content -->
          <div class="relative bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 transform transition-all">
            <div class="text-center">
              <div class="w-14 h-14 mx-auto mb-4 bg-amber-100 rounded-full flex items-center justify-center">
                <ArrowPathIcon class="h-7 w-7 text-amber-600" />
              </div>
              <h3 class="text-lg font-bold text-gray-900 mb-2">Change Pack Type?</h3>
              <p class="text-gray-600 text-sm mb-6">
                Your current progress will be saved, but you'll get a fresh set of 
                {{ totalCount }} organizations with the new pack type.
              </p>
              
              <div class="flex gap-3">
                <UiButton
                  label="Cancel"
                  theme="ghost"
                  expanded
                  @button-click="showChangePackConfirm = false"
                />
                <UiButton
                  label="Change Pack"
                  theme="primary"
                  expanded
                  @button-click="confirmChangePack"
                />
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </PageLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { 
  EnvelopeIcon, 
  FireIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CheckIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/vue/24/outline';
import { usePackStore } from '@/store/pack.store';
import { useSalesUserStore } from '@/store/salesUser.store';
import { useOutreachStore } from '@/store/outreach.store';
import { useApplicationStore } from '@/store/application.store';
import UiButton from '@/components/ui/UiButton.vue';
import UiLoading from '@/components/ui/UiLoading.vue';
import PageLayout from '@/components/layout/PageLayout.vue';
import PackProgress from '@/components/pack/PackProgress.vue';
import PackSelector from '@/components/pack/PackSelector.vue';
import SalesTargetCard from '@/components/pack/SalesTargetCard.vue';
import ResearchForm from '@/components/pack/ResearchForm.vue';
import EmailComposer from '@/components/compose/EmailComposer.vue';
import OrganizationEditModal from '@/components/pack/OrganizationEditModal.vue';
import type { PackType, SalesTarget } from '@/types';

const packStore = usePackStore();
const salesUserStore = useSalesUserStore();
const outreachStore = useOutreachStore();
const applicationStore = useApplicationStore();

// Local state
const showResearch = ref(false);
const showComposer = ref(false);
const showEditModal = ref(false);
const showChangePackConfirm = ref(false);
const editingSalesTarget = ref<SalesTarget | null>(null);
const isSavingResearch = ref(false);
const isSendingEmail = ref(false);
const isCreatingPack = ref(false);

// Computed from stores
const isLoading = computed(() => packStore.isLoading || salesUserStore.isLoading);
const currentPack = computed(() => packStore.currentPack);
const currentSalesTarget = computed(() => packStore.currentSalesTarget);
const salesTargets = computed(() => packStore.salesTargets);
const salesTargetsCount = computed(() => packStore.salesTargets.length);
const currentIndex = computed(() => packStore.currentIndex);
const progress = computed(() => packStore.progress);
const completedCount = computed(() => packStore.completedCount);
const totalCount = computed(() => packStore.totalCount);
const isPackComplete = computed(() => packStore.isPackComplete);
const currentStreak = computed(() => salesUserStore.currentStreak);
const totalPoints = computed(() => salesUserStore.totalPoints);
const completedIds = computed(() => currentPack.value?.completedIds || []);

const isCurrentCompleted = computed(() => {
  if (!currentSalesTarget.value || !currentPack.value) return false;
  return currentPack.value.completedIds.includes(currentSalesTarget.value.id);
});

const packError = computed(() => packStore.error);

const hasContactEmail = computed(() => {
  return currentSalesTarget.value?.hasEmail && currentSalesTarget.value?.primaryContactEmail;
});

const currentContactEmail = computed(() => {
  return currentSalesTarget.value?.primaryContactEmail || '';
});

const currentContactName = computed(() => {
  return currentSalesTarget.value?.primaryContactName || '';
});

// Lifecycle
onMounted(async () => {
  // Load sales user profile
  await salesUserStore.loadSalesUser();
  
  // Try to load today's pack
  await packStore.loadOrCreateTodaysPack();
});

// Methods
function formatPoints(points: number): string {
  if (points >= 1000) {
    return `${(points / 1000).toFixed(1)}k`;
  }
  return points.toString();
}

async function handlePackSelect(type: PackType): Promise<void> {
  isCreatingPack.value = true;
  try {
    await packStore.createNewPack(type);
  } finally {
    isCreatingPack.value = false;
  }
}

function openResearchForm(): void {
  showResearch.value = true;
  showComposer.value = false;
}

function openEmailComposer(): void {
  showComposer.value = true;
  showResearch.value = false;
}

function getInitialResearchData() {
  if (!currentSalesTarget.value) return {};
  
  return {
    contactName: currentSalesTarget.value.primaryContactName || '',
    contactEmail: currentSalesTarget.value.primaryContactEmail || '',
    contactPosition: '',
    contactPhone: ''
  };
}

async function handleResearchSubmit(data: any): Promise<void> {
  if (!currentSalesTarget.value) return;
  
  isSavingResearch.value = true;
  try {
    // Save outreach record with sales target info
    await outreachStore.saveResearch({
      salesTargetId: currentSalesTarget.value.id,
      organizationId: currentSalesTarget.value.organizationId,
      institutionId: currentSalesTarget.value.institutionId,
      targetName: currentSalesTarget.value.name,
      organizationName: currentSalesTarget.value.organizationName,
      institutionName: currentSalesTarget.value.institutionName,
      targetType: currentSalesTarget.value.targetType,
      ...data
    });
    
    // Update local sales target with new contact info so the card displays it
    packStore.updateSalesTargetContact(currentSalesTarget.value.id, {
      primaryContactName: data.contactName,
      primaryContactEmail: data.contactEmail,
      hasContacts: true,
      hasEmail: !!data.contactEmail,
      researchQuality: data.researchGrade
    });
    
    // Mark as completed
    await packStore.markSalesTargetComplete(currentSalesTarget.value.id);
    
    // Add points
    await salesUserStore.addPoints(10); // POINTS.RESEARCH_COMPLETE
    await salesUserStore.incrementContacts();
    
    // Update streak
    await salesUserStore.updateStreak();
    
    // Show success notification
    applicationStore.success(
      'Research Saved!',
      `Contact info for ${currentSalesTarget.value.name} has been saved.`
    );
    
    showResearch.value = false;
    
    // Move to next target
    packStore.nextSalesTarget();
  } catch (err: any) {
    // Show error notification
    applicationStore.error(
      'Save Failed',
      err.message || 'Failed to save research. Please try again.'
    );
  } finally {
    isSavingResearch.value = false;
  }
}

async function handleSendEmail(emailData: any): Promise<void> {
  if (!currentSalesTarget.value) return;
  
  isSendingEmail.value = true;
  
  // Get contact info from current state (EmailComposer doesn't send these)
  const contactName = currentContactName.value || 'Unknown Contact';
  const contactEmail = currentContactEmail.value;
  
  if (!contactEmail) {
    applicationStore.error('Missing Contact', 'No contact email available for this target.');
    isSendingEmail.value = false;
    return;
  }
  
  console.debug('[PackView] Sending email with:', {
    salesTargetId: currentSalesTarget.value.id,
    contactName,
    contactEmail,
    targetType: currentSalesTarget.value.targetType,
    emailSubject: emailData.emailSubject,
  });
  
  try {
    // Save outreach with email and sales target info
    await outreachStore.sendEmail({
      // Sales target identification
      salesTargetId: currentSalesTarget.value.id,
      organizationId: currentSalesTarget.value.organizationId,
      institutionId: currentSalesTarget.value.institutionId,
      // Display names
      targetName: currentSalesTarget.value.name,
      organizationName: currentSalesTarget.value.organizationName,
      institutionName: currentSalesTarget.value.institutionName,
      targetType: currentSalesTarget.value.targetType,
      // Contact info (required fields that EmailComposer doesn't send)
      contactName,
      contactEmail,
      researchGrade: currentSalesTarget.value.researchQuality || 3, // Default to 3 if not researched
      // Email content from composer
      ...emailData
    });
    
    // Update local sales target with contact info so the card displays it
    if (contactName || contactEmail) {
      packStore.updateSalesTargetContact(currentSalesTarget.value.id, {
        primaryContactName: contactName,
        primaryContactEmail: contactEmail,
        hasContacts: true,
        hasEmail: !!contactEmail,
        researchQuality: currentSalesTarget.value.researchQuality || 3
      });
    }
    
    // Mark as completed
    await packStore.markSalesTargetComplete(currentSalesTarget.value.id);
    
    // Add points
    await salesUserStore.addPoints(20); // POINTS.EMAIL_SENT
    await salesUserStore.incrementEmailsSent();
    
    // Update streak
    await salesUserStore.updateStreak();
    
    // Show success notification
    applicationStore.success(
      'Email Sent!',
      `Your email to ${currentSalesTarget.value.name} has been sent successfully.`
    );
    
    showComposer.value = false;
    
    // Move to next target
    packStore.nextSalesTarget();
  } catch (err: any) {
    // Show error notification
    applicationStore.error(
      'Email Failed',
      err.message || 'Failed to send email. Please try again.'
    );
  } finally {
    isSendingEmail.value = false;
  }
}

function handleSkip(): void {
  packStore.skipSalesTarget();
}

function previousSalesTarget(): void {
  packStore.previousSalesTarget();
}

function nextSalesTarget(): void {
  packStore.nextSalesTarget();
}

function goToSalesTarget(index: number): void {
  packStore.goToSalesTarget(index);
}

function startNewPack(): void {
  packStore.reset();
}

async function confirmChangePack(): Promise<void> {
  showChangePackConfirm.value = false;
  await packStore.deleteTodaysPack();
}

async function retryLoadPack(): Promise<void> {
  packStore.reset();
  await packStore.loadOrCreateTodaysPack();
}

function openEditModal(salesTarget: SalesTarget): void {
  editingSalesTarget.value = salesTarget;
  showEditModal.value = true;
}

function closeEditModal(): void {
  showEditModal.value = false;
  editingSalesTarget.value = null;
}

function handleOrganizationSaved(): void {
  applicationStore.success(
    'Organization Updated',
    'The organization details have been saved successfully.'
  );
}
</script>

<style scoped>
/* Modal transition animations */
.modal-enter-active,
.modal-leave-active {
  transition: all 0.2s ease-out;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .relative,
.modal-leave-to .relative {
  transform: scale(0.95);
}
</style>


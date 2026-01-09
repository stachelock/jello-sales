<template>
  <div class="email-composer">
    <!-- Header -->
    <div class="p-4 border-b border-gray-200">
      <h3 class="text-lg font-semibold text-gray-900">Compose Email</h3>
      <p class="text-sm text-gray-500 mt-1">
        To: {{ contactName }} &lt;{{ contactEmail }}&gt;
      </p>
    </div>

    <div class="p-4 space-y-4">
      <!-- Template selector -->
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Template
        </label>
        <div class="flex gap-2 overflow-x-auto pb-2">
          <button
            v-for="template in availableTemplates"
            :key="template.id"
            @click="selectTemplate(template)"
            class="flex-shrink-0 px-3 py-2 rounded-lg border text-sm transition-colors flex items-center gap-1.5"
            :class="[
              selectedTemplate?.id === template.id
                ? 'border-jello-600 bg-jello-50 text-jello-700'
                : 'border-gray-200 hover:border-gray-300 text-gray-700'
            ]"
          >
            <StarIconSolid 
              v-if="templatesStore.isStarredByCurrentUser(template)" 
              class="h-3.5 w-3.5 text-amber-500" 
            />
            {{ template.name }}
          </button>
          <button
            @click="selectedTemplate = null; emailBody = ''"
            class="flex-shrink-0 px-3 py-2 rounded-lg border border-gray-200 hover:border-gray-300 text-sm text-gray-700"
          >
            Custom
          </button>
        </div>
      </div>

      <!-- Subject line -->
      <div>
        <label for="subject" class="block text-sm font-medium text-gray-700 mb-1">
          Subject
        </label>
        <input
          id="subject"
          v-model="emailSubject"
          type="text"
          placeholder="Enter subject line..."
          class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
        />
      </div>

      <!-- Email body -->
      <div>
        <div class="flex items-center justify-between mb-1">
          <label for="body" class="block text-sm font-medium text-gray-700">
            Message
          </label>
          <button
            @click="generateAiEmail"
            :disabled="isGeneratingAi"
            class="inline-flex items-center text-sm text-jello-600 hover:text-jello-700"
          >
            <SparklesIcon class="h-4 w-4 mr-1" />
            {{ isGeneratingAi ? 'Generating...' : 'AI Suggest' }}
          </button>
        </div>
        <textarea
          id="body"
          v-model="emailBody"
          rows="8"
          placeholder="Write your message..."
          class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
        />
      </div>

      <!-- Footer preview -->
      <div v-if="footerSignature" class="bg-gray-50 rounded-lg p-3">
        <p class="text-xs text-gray-500 mb-1">Your signature:</p>
        <div class="text-sm text-gray-700">
          <p class="font-medium">{{ footerSignature.name }}</p>
          <p v-if="footerSignature.title">{{ footerSignature.title }}</p>
          <p>{{ footerSignature.email }}</p>
          <p v-if="footerSignature.phone">{{ footerSignature.phone }}</p>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="flex gap-3 pt-2">
        <UiButton
          label="Send Email"
          theme="primary"
          size="lg"
          :icon="PaperAirplaneIcon"
          :loading="isSending"
          :disabled="!canSend"
          expanded
          @button-click="handleSend"
        />
        <UiButton
          label="Cancel"
          theme="light"
          size="lg"
          @button-click="$emit('cancel')"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { SparklesIcon, PaperAirplaneIcon } from '@heroicons/vue/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/vue/24/solid';
import UiButton from '@/components/ui/UiButton.vue';
import { useSalesUserStore } from '@/store/salesUser.store';
import { useTemplatesStore } from '@/store/templates.store';
import { useFunctionsStore } from '@/store/functions.store';
import type { SalesTarget, SalesTemplate, FooterSignature } from '@/types';

interface Props {
  salesTarget: SalesTarget;
  contactEmail: string;
  contactName: string;
  isSending?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isSending: false
});

const emit = defineEmits<{
  send: [data: { emailSubject: string; emailContent: string; emailTemplateId?: string }];
  cancel: [];
}>();

const salesUserStore = useSalesUserStore();
const templatesStore = useTemplatesStore();
const functionsStore = useFunctionsStore();

// Local state
const emailSubject = ref('');
const emailBody = ref('');
const selectedTemplate = ref<SalesTemplate | null>(null);
const isGeneratingAi = ref(false);

// Computed
const footerSignature = computed(() => salesUserStore.footerSignature);

const availableTemplates = computed(() => templatesStore.sortedForComposer);

const canSend = computed(() => {
  return emailSubject.value.trim() !== '' && emailBody.value.trim() !== '';
});

// Lifecycle
onMounted(async () => {
  await templatesStore.loadTemplates();
});

// Watch template selection
watch(selectedTemplate, (template) => {
  if (template) {
    emailSubject.value = replaceVariables(template.subject);
    emailBody.value = replaceVariables(template.body);
  }
});

// Methods
function replaceVariables(text: string): string {
  const variables: Record<string, string> = {
    '{{organizationName}}': props.salesTarget.organizationName,
    '{{institutionName}}': props.salesTarget.institutionName,
    '{{targetName}}': props.salesTarget.name,
    '{{chapterName}}': props.salesTarget.chapterDesignation || props.salesTarget.organizationName,
    '{{contactName}}': props.contactName,
    '{{contactFirstName}}': props.contactName.split(' ')[0] || props.contactName,
    '{{yourName}}': footerSignature.value?.name || 'Your Name',
    '{{yourTitle}}': footerSignature.value?.title || 'Your Title',
    '{{yourEmail}}': footerSignature.value?.email || 'your@email.com',
    '{{yourPhone}}': footerSignature.value?.phone || '',
  };

  let result = text;
  for (const [key, value] of Object.entries(variables)) {
    result = result.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
  }
  return result;
}

function selectTemplate(template: SalesTemplate): void {
  selectedTemplate.value = template;
}

async function generateAiEmail(): Promise<void> {
  isGeneratingAi.value = true;
  
  try {
    const result = await functionsStore.callFunction<{
      subject: string;
      body: string;
    }>({
      function_name: 'salesGenerateAiEmail',
      function_payload: {
        salesTargetId: props.salesTarget.id,
        organizationId: props.salesTarget.organizationId,
        institutionId: props.salesTarget.institutionId,
        targetName: props.salesTarget.name,
        organizationName: props.salesTarget.organizationName,
        institutionName: props.salesTarget.institutionName,
        targetType: props.salesTarget.targetType,
        contactName: props.contactName,
        senderName: footerSignature.value?.name,
        senderTitle: footerSignature.value?.title
      }
    });

    if (result) {
      emailSubject.value = result.subject;
      emailBody.value = result.body;
    }
  } catch (error) {
    console.error('[EmailComposer] AI generation failed:', error);
    // Fallback to a default template
    emailSubject.value = `Empower ${props.salesTarget.organizationName} at ${props.salesTarget.institutionName} with Shirly`;
    emailBody.value = `Dear ${props.contactName.split(' ')[0] || 'there'},

I hope this message finds you well! I'm reaching out to introduce Shirly—a platform designed to help organizations like ${props.salesTarget.organizationName} at ${props.salesTarget.institutionName} streamline operations and engage members effectively.

Would you be available for a brief chat to explore how we can help?

Best regards,
${footerSignature.value?.name || 'Your Name'}`;
  } finally {
    isGeneratingAi.value = false;
  }
}

function handleSend(): void {
  if (!canSend.value) return;

  // Append footer signature to email body
  let fullBody = emailBody.value;
  if (footerSignature.value) {
    fullBody += `\n\n--\n${footerSignature.value.name}`;
    if (footerSignature.value.title) {
      fullBody += `\n${footerSignature.value.title}`;
    }
    fullBody += `\n${footerSignature.value.email}`;
    if (footerSignature.value.phone) {
      fullBody += `\n${footerSignature.value.phone}`;
    }
  }

  emit('send', {
    emailSubject: emailSubject.value,
    emailContent: fullBody,
    emailTemplateId: selectedTemplate.value?.id
  });
}
</script>


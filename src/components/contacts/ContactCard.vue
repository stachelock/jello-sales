<template>
  <div 
    class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow cursor-pointer"
    @click="$emit('view', contact)"
  >
    <div class="flex items-start gap-3">
      <!-- Avatar -->
      <div class="flex-shrink-0 w-12 h-12 rounded-full bg-jello-100 flex items-center justify-center">
        <span class="text-jello-600 font-semibold text-lg">
          {{ initials }}
        </span>
      </div>
      
      <!-- Content -->
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="font-semibold text-gray-900 truncate">{{ contact.name }}</h3>
            <p v-if="contact.title" class="text-sm text-gray-500 truncate">{{ contact.title }}</p>
          </div>
          
          <!-- Quality stars -->
          <div v-if="contact.researchQuality" class="flex items-center flex-shrink-0">
            <StarIcon 
              v-for="i in 5"
              :key="i"
              class="h-3.5 w-3.5"
              :class="i <= contact.researchQuality ? 'text-yellow-400' : 'text-gray-200'"
            />
          </div>
        </div>
        
        <!-- Contact info -->
        <div class="mt-2 space-y-1">
          <a 
            v-if="contact.email"
            :href="`mailto:${contact.email}`"
            class="flex items-center text-sm text-gray-600 hover:text-jello-600"
            @click.stop
          >
            <EnvelopeIcon class="h-4 w-4 mr-1.5 flex-shrink-0" />
            <span class="truncate">{{ contact.email }}</span>
          </a>
          
          <a 
            v-if="contact.phone"
            :href="`tel:${contact.phone}`"
            class="flex items-center text-sm text-gray-600 hover:text-jello-600"
            @click.stop
          >
            <PhoneIcon class="h-4 w-4 mr-1.5 flex-shrink-0" />
            <span>{{ contact.phone }}</span>
          </a>
        </div>
        
        <!-- Organization/Institution info -->
        <div v-if="showSource && (organizationName || institutionName)" class="mt-2 pt-2 border-t border-gray-100">
          <p class="text-xs text-gray-500 truncate">
            <span v-if="organizationName" class="font-medium">{{ organizationName }}</span>
            <span v-if="organizationName && institutionName"> • </span>
            <span v-if="institutionName">{{ institutionName }}</span>
          </p>
        </div>
        
        <!-- Added info and actions -->
        <div class="mt-2 flex items-center justify-between">
          <p v-if="formattedDate" class="text-xs text-gray-400">
            Added {{ formattedDate }}
          </p>
          
          <div class="flex items-center gap-3">
            <!-- Send Email button - shows if contact has email and hasn't been emailed yet -->
            <button
              v-if="contact.email && showSendEmail"
              @click.stop="$emit('send-email', contact)"
              class="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1"
            >
              <PaperAirplaneIcon class="h-3.5 w-3.5" />
              Send Email
            </button>
            <button
              @click.stop="$emit('edit', contact)"
              class="text-xs text-jello-600 hover:text-jello-700 font-medium"
            >
              Edit
            </button>
            <button
              v-if="showDelete"
              @click.stop="$emit('delete', contact)"
              class="text-xs text-red-500 hover:text-red-600 font-medium"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { EnvelopeIcon, PhoneIcon, PaperAirplaneIcon } from '@heroicons/vue/24/outline';
import { StarIcon } from '@heroicons/vue/24/solid';
import type { InstitutionContact } from '@/services/institution-contacts.service';

interface ContactWithMeta extends InstitutionContact {
  _organizationName?: string;
  _institutionName?: string;
  _targetName?: string;
}

interface Props {
  contact: ContactWithMeta;
  showSource?: boolean;
  showDelete?: boolean;
  showSendEmail?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showSource: false,
  showDelete: false,
  showSendEmail: false
});

defineEmits<{
  view: [contact: ContactWithMeta];
  edit: [contact: ContactWithMeta];
  delete: [contact: ContactWithMeta];
  'send-email': [contact: ContactWithMeta];
}>();

const initials = computed(() => {
  const name = props.contact.name || '';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
});

const organizationName = computed(() => props.contact._organizationName || '');
const institutionName = computed(() => props.contact._institutionName || '');

const formattedDate = computed(() => {
  const dateStr = props.contact.createdAt;
  if (!dateStr) return '';
  
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'today';
    if (diffDays === 1) return 'yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
});
</script>


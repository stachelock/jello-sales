<template>
  <div class="org-card">
    <!-- Header with org name and type -->
    <div class="org-card-header">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-lg font-bold truncate">{{ organization.name }}</h2>
          <p v-if="organization.type" class="text-sm opacity-90 capitalize">
            {{ organization.type }}
          </p>
        </div>
        <div class="flex items-center gap-2">
          <!-- Completion status -->
          <span 
            v-if="isCompleted"
            class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/20 text-white"
          >
            <CheckCircleIcon class="h-4 w-4 mr-1" />
            Done
          </span>
        </div>
      </div>
    </div>
    
    <!-- Card body with contact info -->
    <div class="p-4 space-y-4">
      <!-- Primary contact section -->
      <div v-if="primaryContact" class="space-y-3">
        <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider">
          Primary Contact
        </h3>
        
        <div class="space-y-2">
          <!-- Name -->
          <div class="flex items-center gap-2">
            <UserIcon class="h-4 w-4 text-gray-400" />
            <span class="text-gray-900 font-medium">{{ primaryContact.name }}</span>
            <span v-if="primaryContact.title" class="text-gray-500 text-sm">
              - {{ primaryContact.title }}
            </span>
          </div>
          
          <!-- Email -->
          <div v-if="primaryContact.email" class="flex items-center gap-2">
            <EnvelopeIcon class="h-4 w-4 text-gray-400" />
            <a 
              :href="`mailto:${primaryContact.email}`" 
              class="text-jello-600 hover:text-jello-700"
            >
              {{ primaryContact.email }}
            </a>
          </div>
          
          <!-- Phone -->
          <div v-if="primaryContact.phone" class="flex items-center gap-2">
            <PhoneIcon class="h-4 w-4 text-gray-400" />
            <a 
              :href="`tel:${primaryContact.phone}`" 
              class="text-jello-600 hover:text-jello-700"
            >
              {{ primaryContact.phone }}
            </a>
          </div>
        </div>
      </div>
      
      <!-- No contact info message -->
      <div v-else class="text-center py-4">
        <UserIcon class="h-8 w-8 text-gray-300 mx-auto mb-2" />
        <p class="text-gray-500 text-sm">No contact information available</p>
        <p class="text-gray-400 text-xs mt-1">Research needed!</p>
      </div>
      
      <!-- Address section -->
      <div v-if="address" class="space-y-2">
        <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider">
          Address
        </h3>
        <div class="flex items-start gap-2">
          <MapPinIcon class="h-4 w-4 text-gray-400 mt-0.5" />
          <div class="text-gray-700 text-sm">
            <p v-if="address.street1">{{ address.street1 }}</p>
            <p v-if="address.street2">{{ address.street2 }}</p>
            <p>{{ addressCityStateZip }}</p>
          </div>
        </div>
      </div>
      
      <!-- Tags/Categories -->
      <div v-if="tags.length > 0" class="flex flex-wrap gap-2">
        <span 
          v-for="tag in tags" 
          :key="tag"
          class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700"
        >
          {{ tag }}
        </span>
      </div>
    </div>
    
    <!-- Card footer with actions -->
    <div class="px-4 py-3 bg-gray-50 border-t border-gray-100">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { 
  UserIcon, 
  EnvelopeIcon, 
  PhoneIcon, 
  MapPinIcon,
  CheckCircleIcon
} from '@heroicons/vue/24/outline';
import type { Organization, OrganizationContact, OrganizationAddress } from '@/types';

interface Props {
  organization: Organization;
  isCompleted?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isCompleted: false
});

const primaryContact = computed((): OrganizationContact | null => {
  const contacts = props.organization.details?.contacts;
  if (!contacts || contacts.length === 0) return null;
  
  // Find primary contact or return first
  return contacts.find(c => c.isPrimary) || contacts[0];
});

const address = computed((): OrganizationAddress | null => {
  return props.organization.details?.primaryAddress || null;
});

const addressCityStateZip = computed((): string => {
  if (!address.value) return '';
  const parts = [
    address.value.city,
    address.value.state,
    address.value.zipCode
  ].filter(Boolean);
  
  if (parts.length >= 2) {
    return `${parts[0]}, ${parts.slice(1).join(' ')}`;
  }
  return parts.join(' ');
});

const tags = computed((): string[] => {
  return props.organization.details?.tags || [];
});
</script>


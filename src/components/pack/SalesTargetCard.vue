<template>
  <div class="sales-target-card">
    <!-- Header with org name and institution -->
    <div class="sales-target-card-header">
      <div class="flex items-center justify-between">
        <div class="flex-1 min-w-0">
          <!-- Parent organization name -->
          <h2 class="text-lg font-bold truncate">{{ salesTarget.organizationName }}</h2>
          <!-- Institution name -->
          <p class="text-sm opacity-90 truncate">
            {{ salesTarget.institutionName }}
            <span v-if="salesTarget.chapterDesignation" class="opacity-75">
              ({{ salesTarget.chapterDesignation }})
            </span>
          </p>
          <!-- Conference badge if applicable -->
          <span 
            v-if="salesTarget.conference" 
            class="inline-flex items-center mt-1 px-2 py-0.5 rounded text-xs font-medium bg-white/20 text-white"
          >
            {{ salesTarget.conference }}
          </span>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <!-- Edit organization button -->
          <button
            type="button"
            class="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
            title="Edit organization"
            @click="emit('edit', salesTarget)"
          >
            <Cog6ToothIcon class="h-4 w-4 text-white" />
          </button>
          <!-- Completion status -->
          <span 
            v-if="isCompleted"
            class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/20 text-white"
          >
            <CheckCircleIcon class="h-4 w-4 mr-1" />
            Done
          </span>
          <!-- Research quality badge -->
          <span 
            v-if="salesTarget.researchQuality"
            class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
            :class="researchQualityClass"
          >
            {{ salesTarget.researchQuality }}/5
          </span>
        </div>
      </div>
    </div>
    
    <!-- Card body with contact info -->
    <div class="p-4 space-y-4">
      <!-- Primary contact section -->
      <div v-if="salesTarget.hasContacts && salesTarget.primaryContactName" class="space-y-3">
        <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider">
          Primary Contact
        </h3>
        
        <div class="space-y-2">
          <!-- Name -->
          <div class="flex items-center gap-2">
            <UserIcon class="h-4 w-4 text-gray-400" />
            <span class="text-gray-900 font-medium">{{ salesTarget.primaryContactName }}</span>
          </div>
          
          <!-- Email -->
          <div v-if="salesTarget.primaryContactEmail" class="flex items-center gap-2">
            <EnvelopeIcon class="h-4 w-4 text-gray-400" />
            <a 
              :href="`mailto:${salesTarget.primaryContactEmail}`" 
              class="text-jello-600 hover:text-jello-700"
            >
              {{ salesTarget.primaryContactEmail }}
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
      
      <!-- Location section -->
      <div v-if="hasLocation" class="space-y-2">
        <h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider">
          Location
        </h3>
        <div class="flex items-start gap-2">
          <MapPinIcon class="h-4 w-4 text-gray-400 mt-0.5" />
          <div class="text-gray-700 text-sm">
            <p>{{ locationDisplay }}</p>
          </div>
        </div>
      </div>
      
      <!-- Tags/Categories -->
      <div v-if="salesTarget.tags && salesTarget.tags.length > 0" class="flex flex-wrap gap-2">
        <span 
          v-for="tag in salesTarget.tags" 
          :key="tag"
          class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
          :class="getTagClass(tag)"
        >
          {{ formatTag(tag) }}
        </span>
      </div>
      
      <!-- Social media links -->
      <div v-if="hasSocialLinks" class="flex items-center gap-3">
        <a 
          v-if="salesTarget.website" 
          :href="salesTarget.website" 
          target="_blank"
          class="text-gray-400 hover:text-gray-600"
          title="Website"
        >
          <GlobeAltIcon class="h-5 w-5" />
        </a>
        <span 
          v-if="salesTarget.hasInstagram" 
          class="text-pink-400"
          title="Has Instagram"
        >
          <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
          </svg>
        </span>
        <span 
          v-if="salesTarget.hasFacebook" 
          class="text-blue-500"
          title="Has Facebook"
        >
          <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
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
  MapPinIcon,
  CheckCircleIcon,
  GlobeAltIcon,
  Cog6ToothIcon
} from '@heroicons/vue/24/outline';
import type { SalesTarget } from '@/types';

interface Props {
  salesTarget: SalesTarget;
  isCompleted?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isCompleted: false
});

const emit = defineEmits<{
  edit: [salesTarget: SalesTarget];
}>();

const hasLocation = computed((): boolean => {
  return !!(props.salesTarget.city || props.salesTarget.state);
});

const locationDisplay = computed((): string => {
  const parts = [
    props.salesTarget.city,
    props.salesTarget.state
  ].filter(Boolean);
  return parts.join(', ');
});

const hasSocialLinks = computed((): boolean => {
  return !!(props.salesTarget.website || props.salesTarget.hasInstagram || props.salesTarget.hasFacebook);
});

const researchQualityClass = computed((): string => {
  const quality = props.salesTarget.researchQuality || 0;
  if (quality >= 4) return 'bg-green-100 text-green-800';
  if (quality >= 2) return 'bg-yellow-100 text-yellow-800';
  return 'bg-red-100 text-red-800';
});

function getTagClass(tag: string): string {
  const tagLower = tag.toLowerCase();
  if (tagLower === 'sorority' || tagLower === 'panhellenic') {
    return 'bg-pink-100 text-pink-800';
  }
  if (tagLower === 'fraternity' || tagLower === 'ifc') {
    return 'bg-blue-100 text-blue-800';
  }
  if (tagLower === 'civic' || tagLower === 'service') {
    return 'bg-green-100 text-green-800';
  }
  return 'bg-gray-100 text-gray-700';
}

function formatTag(tag: string): string {
  return tag.charAt(0).toUpperCase() + tag.slice(1).toLowerCase();
}
</script>

<style scoped>
.sales-target-card {
  @apply bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden;
}

.sales-target-card-header {
  @apply bg-jello-600 text-white px-4 py-3;
}
</style>


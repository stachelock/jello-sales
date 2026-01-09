<template>
  <div
    class="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
    @click="$emit('click')"
  >
    <div class="p-4">
      <!-- Header -->
      <div class="flex items-start justify-between gap-3">
        <div class="flex-1 min-w-0">
          <h3 class="text-base font-semibold text-gray-900 truncate">
            {{ organization.organizationName || organization.name }}
          </h3>
          <p class="text-sm text-gray-500 truncate">
            {{ organization.institutionName }}
          </p>
        </div>
        <button
          @click.stop="$emit('edit', organization)"
          class="flex-shrink-0 p-2 text-gray-400 hover:text-jello-600 hover:bg-jello-50 rounded-lg transition-colors"
          title="Edit organization"
        >
          <PencilSquareIcon class="h-5 w-5" />
        </button>
      </div>

      <!-- Location -->
      <div v-if="locationText" class="mt-2 flex items-center gap-1.5 text-sm text-gray-500">
        <MapPinIcon class="h-4 w-4 flex-shrink-0" />
        <span class="truncate">{{ locationText }}</span>
      </div>

      <!-- Tags -->
      <div v-if="organization.tags && organization.tags.length > 0" class="mt-3 flex flex-wrap gap-1.5">
        <span
          v-for="tag in displayedTags"
          :key="tag"
          class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
          :class="getTagClass(tag)"
        >
          {{ formatTag(tag) }}
        </span>
        <span
          v-if="organization.tags.length > 3"
          class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500"
        >
          +{{ organization.tags.length - 3 }} more
        </span>
      </div>

      <!-- Indicators -->
      <div class="mt-3 flex items-center gap-3 text-xs text-gray-500">
        <span v-if="organization.type" class="flex items-center gap-1">
          <BuildingOffice2Icon class="h-3.5 w-3.5" />
          {{ formatType(organization.type) }}
        </span>
        <span v-if="organization.conference" class="flex items-center gap-1">
          <AcademicCapIcon class="h-3.5 w-3.5" />
          {{ organization.conference }}
        </span>
        <span v-if="organization.hasContacts" class="flex items-center gap-1 text-green-600">
          <CheckCircleIcon class="h-3.5 w-3.5" />
          Has contacts
        </span>
        <span v-else class="flex items-center gap-1 text-amber-500">
          <ExclamationCircleIcon class="h-3.5 w-3.5" />
          Needs research
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { 
  PencilSquareIcon,
  MapPinIcon,
  BuildingOffice2Icon,
  AcademicCapIcon,
  CheckCircleIcon,
  ExclamationCircleIcon
} from '@heroicons/vue/24/outline';
import type { SalesTarget } from '@/types';

const props = defineProps<{
  organization: SalesTarget;
}>();

defineEmits<{
  click: [];
  edit: [org: SalesTarget];
}>();

const locationText = computed(() => {
  const parts: string[] = [];
  if (props.organization.city) parts.push(props.organization.city);
  if (props.organization.state) parts.push(props.organization.state);
  return parts.join(', ');
});

const displayedTags = computed(() => {
  return props.organization.tags?.slice(0, 3) || [];
});

function formatTag(tag: string): string {
  return tag.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function formatType(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

function getTagClass(tag: string): string {
  const tagLower = tag.toLowerCase();
  
  if (tagLower === 'sorority' || tagLower === 'panhellenic') {
    return 'bg-pink-100 text-pink-700';
  }
  if (tagLower === 'fraternity' || tagLower === 'ifc') {
    return 'bg-blue-100 text-blue-700';
  }
  if (tagLower === 'nphc' || tagLower === 'divine_nine') {
    return 'bg-purple-100 text-purple-700';
  }
  if (tagLower === 'service' || tagLower === 'civic') {
    return 'bg-green-100 text-green-700';
  }
  if (tagLower === 'honor_society' || tagLower === 'professional') {
    return 'bg-amber-100 text-amber-700';
  }
  
  return 'bg-gray-100 text-gray-700';
}
</script>


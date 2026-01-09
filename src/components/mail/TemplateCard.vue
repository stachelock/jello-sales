<template>
  <div class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
    <div class="p-4">
      <div class="flex items-start justify-between gap-3">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <h3 class="font-medium text-gray-900">{{ template.name }}</h3>
            <span 
              v-if="!template.isGlobal"
              class="inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-medium bg-jello-100 text-jello-700"
            >
              Personal
            </span>
          </div>
          <p class="text-sm text-gray-500 mt-0.5 truncate">{{ template.subject }}</p>
        </div>
        <div class="flex items-center gap-2">
          <button
            @click.stop="$emit('toggle-star', template.id)"
            class="p-1.5 rounded-lg transition-colors"
            :class="isStarred ? 'text-amber-500 hover:bg-amber-50' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'"
            :title="isStarred ? 'Unstar template' : 'Star template'"
          >
            <StarIconSolid v-if="isStarred" class="h-5 w-5" />
            <StarIconOutline v-else class="h-5 w-5" />
          </button>
          <span 
            class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize"
            :class="getCategoryClasses(template.category)"
          >
            {{ template.category }}
          </span>
        </div>
      </div>
      
      <p class="text-sm text-gray-600 mt-2 line-clamp-2">
        {{ truncateBody(template.body) }}
      </p>
      
      <div class="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
        <span class="text-xs text-gray-400">
          Used {{ template.usageCount }} times
        </span>
        <div class="flex gap-2">
          <button
            @click="$emit('edit', template)"
            class="text-sm text-jello-600 hover:text-jello-700 font-medium"
          >
            Edit
          </button>
          <button
            @click="$emit('delete', template)"
            class="text-sm text-red-600 hover:text-red-700 font-medium"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { StarIcon as StarIconOutline } from '@heroicons/vue/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/vue/24/solid';
import type { SalesTemplate, TemplateCategory } from '@/types';

interface Props {
  template: SalesTemplate;
  isStarred?: boolean;
}

defineProps<Props>();

defineEmits<{
  edit: [template: SalesTemplate];
  delete: [template: SalesTemplate];
  'toggle-star': [templateId: string];
}>();

function getCategoryClasses(category: TemplateCategory): string {
  const classes: Record<TemplateCategory, string> = {
    'general': 'bg-gray-100 text-gray-700',
    'sorority': 'bg-pink-100 text-pink-700',
    'fraternity': 'bg-blue-100 text-blue-700',
    'civic': 'bg-green-100 text-green-700',
    'sports': 'bg-orange-100 text-orange-700',
    'professional': 'bg-purple-100 text-purple-700',
    'follow-up': 'bg-yellow-100 text-yellow-700'
  };
  return classes[category] || classes.general;
}

function truncateBody(body: string): string {
  const lines = body.split('\n').filter(l => l.trim());
  const firstLine = lines[0] || '';
  return firstLine.length > 100 ? firstLine.substring(0, 100) + '...' : firstLine;
}
</script>

<style scoped>
.text-2xs {
  font-size: 0.625rem;
  line-height: 0.875rem;
}
</style>


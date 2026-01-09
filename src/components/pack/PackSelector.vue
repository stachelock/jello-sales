<template>
  <div class="pack-selector">
    <h3 class="text-lg font-semibold text-gray-900 mb-4">Choose Your Pack</h3>
    
    <!-- Loading state -->
    <div v-if="isLoadingDefinitions" class="flex justify-center py-8">
      <UiLoading size="lg" theme="primary" />
    </div>
    
    <!-- Pack options by category -->
    <div v-else-if="packDefinitionsByCategory && Object.keys(packDefinitionsByCategory).length > 0">
      <div 
        v-for="(packs, category) in packDefinitionsByCategory" 
        :key="category"
        class="mb-6"
      >
        <h4 class="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
          {{ formatCategory(category) }}
        </h4>
        <div class="grid grid-cols-2 gap-3">
          <button
            v-for="pack in packs"
            :key="pack.id"
            @click="selectPack(pack.id)"
            :disabled="loading"
            class="pack-option-card"
            :class="{ 'pack-option-selected': selectedType === pack.id }"
          >
            <component 
              :is="getPackIcon(pack)" 
              class="h-8 w-8 mb-2"
              :style="pack.color ? { color: pack.color } : undefined"
            />
            <span class="text-sm font-medium">{{ pack.name }}</span>
            <span class="text-xs text-gray-500 mt-1 line-clamp-2">{{ pack.description || `${pack.estimatedCount || '?'} targets` }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Fallback to hardcoded options -->
    <div v-else class="grid grid-cols-2 gap-3">
      <button
        v-for="option in fallbackPackOptions"
        :key="option.type"
        @click="selectPack(option.type)"
        :disabled="loading"
        class="pack-option-card"
        :class="{ 'pack-option-selected': selectedType === option.type }"
      >
        <component :is="option.icon" class="h-8 w-8 mb-2" />
        <span class="text-sm font-medium">{{ option.label }}</span>
        <span class="text-xs text-gray-500 mt-1">{{ option.description }}</span>
      </button>
    </div>
    
    <div class="mt-6">
      <UiButton
        label="Start Pack"
        theme="primary"
        size="lg"
        expanded
        :loading="loading"
        :disabled="!selectedType || loading"
        @button-click="confirmSelection"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { 
  SparklesIcon, 
  AcademicCapIcon, 
  UserGroupIcon,
  BuildingOfficeIcon,
  GlobeAmericasIcon,
  ClockIcon,
  HeartIcon,
  StarIcon,
  BoltIcon,
  TrophyIcon
} from '@heroicons/vue/24/outline';
import { usePackStore } from '@/store/pack.store';
import UiButton from '@/components/ui/UiButton.vue';
import UiLoading from '@/components/ui/UiLoading.vue';
import type { PackType, PackDefinition, PackCategory } from '@/types';

interface FallbackPackOption {
  type: PackType;
  label: string;
  description: string;
  icon: any;
}

const props = defineProps<{
  loading?: boolean;
}>();

const emit = defineEmits<{
  select: [type: PackType];
}>();

const packStore = usePackStore();

const selectedType = ref<PackType | null>(null);
const isLoadingDefinitions = ref(false);

// Computed
const packDefinitionsByCategory = computed(() => packStore.packDefinitionsByCategory);

// Icon mapping for pack definitions
const iconMap: Record<string, any> = {
  'random': SparklesIcon,
  'academic': AcademicCapIcon,
  'greek': UserGroupIcon,
  'civic': BuildingOfficeIcon,
  'geographic': GlobeAmericasIcon,
  'time': ClockIcon,
  'sorority': HeartIcon,
  'fraternity': StarIcon,
  'conference': AcademicCapIcon,
  'hot': BoltIcon,
  'top': TrophyIcon,
  'default': SparklesIcon
};

// Fallback options if Firestore pack definitions aren't loaded
const fallbackPackOptions: FallbackPackOption[] = [
  {
    type: 'random',
    label: 'Random Mix',
    description: '10 random orgs',
    icon: SparklesIcon
  },
  {
    type: 'sec',
    label: 'SEC Schools',
    description: 'Southeastern Conf.',
    icon: AcademicCapIcon
  },
  {
    type: 'big-ten',
    label: 'Big Ten',
    description: 'Big Ten Conference',
    icon: AcademicCapIcon
  },
  {
    type: 'sororities',
    label: 'Sororities',
    description: 'Greek organizations',
    icon: UserGroupIcon
  },
  {
    type: 'fraternities',
    label: 'Fraternities',
    description: 'Greek organizations',
    icon: UserGroupIcon
  },
  {
    type: 'civic',
    label: 'Civic Orgs',
    description: 'Community groups',
    icon: BuildingOfficeIcon
  },
  {
    type: 'acc',
    label: 'ACC Schools',
    description: 'Atlantic Coast Conf.',
    icon: AcademicCapIcon
  },
  {
    type: 'not-contacted-30',
    label: 'Not Contacted',
    description: '30+ days ago',
    icon: ClockIcon
  }
];

// Methods
function getPackIcon(pack: PackDefinition): any {
  // Check if pack has a specific icon defined
  if (pack.icon && iconMap[pack.icon]) {
    return iconMap[pack.icon];
  }
  
  // Try to determine icon by category
  if (pack.category && iconMap[pack.category]) {
    return iconMap[pack.category];
  }
  
  // Try to determine icon by id patterns
  if (pack.id.includes('sorority') || pack.id.includes('sororities')) return HeartIcon;
  if (pack.id.includes('fraternity') || pack.id.includes('fraternities')) return StarIcon;
  if (pack.id.includes('sec') || pack.id.includes('big-ten') || pack.id.includes('acc') || pack.id.includes('conference')) return AcademicCapIcon;
  if (pack.id.includes('civic')) return BuildingOfficeIcon;
  if (pack.id.includes('random')) return SparklesIcon;
  if (pack.id.includes('hot') || pack.id.includes('trending')) return BoltIcon;
  
  return SparklesIcon;
}

function formatCategory(category: string): string {
  const categoryLabels: Record<PackCategory, string> = {
    conference: 'Conference Packs',
    greek: 'Greek Organizations',
    civic: 'Civic Organizations',
    geographic: 'By Location',
    religious: 'Religious Organizations',
    type: 'By Type',
    custom: 'Special Packs'
  };
  
  return categoryLabels[category as PackCategory] || category.charAt(0).toUpperCase() + category.slice(1);
}

function selectPack(type: PackType): void {
  selectedType.value = type;
}

function confirmSelection(): void {
  if (selectedType.value) {
    emit('select', selectedType.value);
  }
}

// Load pack definitions on mount
onMounted(async () => {
  if (!packStore.packDefinitionsLoaded) {
    isLoadingDefinitions.value = true;
    try {
      await packStore.fetchPackDefinitions();
    } finally {
      isLoadingDefinitions.value = false;
    }
  }
});
</script>

<style scoped>
.pack-option-card {
  @apply flex flex-col items-center p-4 rounded-xl border-2 border-gray-200;
  @apply transition-all duration-150 hover:border-jello-400 hover:bg-jello-50;
  @apply focus:outline-none focus:ring-2 focus:ring-jello-500 focus:ring-offset-2;
  @apply disabled:opacity-50 disabled:cursor-not-allowed;
}

.pack-option-selected {
  @apply border-jello-600 bg-jello-50;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>

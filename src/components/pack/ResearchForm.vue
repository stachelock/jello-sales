<template>
  <div class="research-form bg-white rounded-xl shadow-sm border border-gray-200 p-4">
    <h3 class="text-base font-semibold text-gray-900 mb-4">
      Research Contact Info
    </h3>
    
    <form @submit.prevent="handleSubmit" class="space-y-4">
      <!-- Contact Name -->
      <div>
        <label for="contactName" class="block text-sm font-medium text-gray-700 mb-1">
          Contact Name <span class="text-red-500">*</span>
        </label>
        <input
          id="contactName"
          v-model="form.contactName"
          type="text"
          required
          placeholder="John Doe"
          class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
        />
      </div>
      
      <!-- Contact Email -->
      <div>
        <label for="contactEmail" class="block text-sm font-medium text-gray-700 mb-1">
          Email <span class="text-red-500">*</span>
        </label>
        <input
          id="contactEmail"
          v-model="form.contactEmail"
          type="email"
          required
          placeholder="john@example.com"
          class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
        />
      </div>
      
      <!-- Contact Position -->
      <div>
        <label for="contactPosition" class="block text-sm font-medium text-gray-700 mb-1">
          Position/Title
        </label>
        <input
          id="contactPosition"
          v-model="form.contactPosition"
          type="text"
          placeholder="President, Advisor, etc."
          class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
        />
      </div>
      
      <!-- Contact Phone -->
      <div>
        <label for="contactPhone" class="block text-sm font-medium text-gray-700 mb-1">
          Phone
        </label>
        <input
          id="contactPhone"
          v-model="form.contactPhone"
          type="tel"
          placeholder="+1 (555) 123-4567"
          class="w-full rounded-lg border-gray-300 focus:border-jello-500 focus:ring-jello-500"
        />
      </div>
      
      <!-- Research Grade -->
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Research Quality
        </label>
        <div class="flex items-center gap-1">
          <button
            v-for="star in 5"
            :key="star"
            type="button"
            @click="form.researchGrade = star"
            class="grade-star p-1"
          >
            <StarIcon 
              class="h-6 w-6"
              :class="star <= form.researchGrade ? 'grade-star-filled' : 'grade-star-empty'"
            />
          </button>
          <span class="ml-2 text-sm text-gray-500">
            {{ gradeLabel }}
          </span>
        </div>
      </div>
      
      <!-- Submit buttons -->
      <div class="flex gap-3 pt-2">
        <UiButton
          label="Save & Continue"
          theme="primary"
          type="submit"
          :loading="isSubmitting"
          :disabled="!isValid"
          expanded
        />
        <UiButton
          label="Skip"
          theme="light"
          type="button"
          @button-click="$emit('skip')"
        />
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { StarIcon } from '@heroicons/vue/24/solid';
import UiButton from '@/components/ui/UiButton.vue';

interface ResearchFormData {
  contactName: string;
  contactEmail: string;
  contactPosition: string;
  contactPhone: string;
  researchGrade: number;
}

interface Props {
  initialData?: Partial<ResearchFormData>;
  isSubmitting?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isSubmitting: false
});

const emit = defineEmits<{
  submit: [data: ResearchFormData];
  skip: [];
}>();

const form = ref<ResearchFormData>({
  contactName: '',
  contactEmail: '',
  contactPosition: '',
  contactPhone: '',
  researchGrade: 3,
  ...props.initialData
});

// Watch for initial data changes
watch(() => props.initialData, (newData) => {
  if (newData) {
    form.value = { ...form.value, ...newData };
  }
}, { immediate: true });

const isValid = computed(() => {
  return form.value.contactName.trim() !== '' && 
         form.value.contactEmail.trim() !== '' &&
         isValidEmail(form.value.contactEmail);
});

const gradeLabel = computed(() => {
  const labels: Record<number, string> = {
    1: 'Poor',
    2: 'Fair',
    3: 'Good',
    4: 'Very Good',
    5: 'Excellent'
  };
  return labels[form.value.researchGrade] || 'Good';
});

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function handleSubmit(): void {
  if (isValid.value) {
    emit('submit', { ...form.value });
  }
}
</script>


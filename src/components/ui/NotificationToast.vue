<template>
  <TransitionRoot appear :show="notification.isOpen" as="template" @after-leave="onAfterLeave">
    <div 
      aria-live="assertive" 
      :class="['pointer-events-none fixed inset-0 flex px-4 py-6 sm:p-6', verticalAlignClass]"
      :style="containerStyle"
    >
      <div class="flex w-full flex-col items-center space-y-4" :class="horizontalAlignClass">
        <TransitionChild 
          as="template" 
          enter="duration-300 ease-out transform"
          enter-from="translate-y-4 opacity-0 sm:translate-y-0 sm:translate-x-4"
          enter-to="translate-y-0 opacity-100 sm:translate-x-0" 
          leave="duration-200 ease-in"
          leave-from="opacity-100" 
          leave-to="opacity-0"
        >
          <div 
            v-if="notification.isOpen" 
            :class="[themeClass]"
            class="pointer-events-auto w-full max-w-sm overflow-hidden rounded-lg shadow-lg ring-1 ring-black ring-opacity-5"
          >
            <div class="p-4">
              <div class="flex items-start">
                <component :is="iconComponent" class="h-6 w-6 flex-shrink-0" aria-hidden="true" />
                <div class="ml-3 w-0 flex-1 pt-0.5">
                  <p class="text-sm font-medium" :class="textClass">{{ notification.title }}</p>
                  <p v-if="notification.message" class="mt-1 text-sm opacity-90" :class="textClass">
                    {{ notification.message }}
                  </p>
                </div>
                <button 
                  type="button" 
                  @click="hideNotification"
                  class="ml-4 inline-flex rounded-md text-current opacity-70 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-offset-2"
                  :class="focusRingClass"
                >
                  <span class="sr-only">Close</span>
                  <XMarkIcon class="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </TransitionChild>
      </div>
    </div>
  </TransitionRoot>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { 
  CheckCircleIcon, 
  ExclamationTriangleIcon, 
  ExclamationCircleIcon, 
  InformationCircleIcon 
} from '@heroicons/vue/24/outline';
import { XMarkIcon } from '@heroicons/vue/20/solid';
import { TransitionRoot, TransitionChild } from '@headlessui/vue';
import { useApplicationStore, type NotificationState } from '@/store/application.store';

const props = defineProps<{ 
  notification: NotificationState 
}>();

const applicationStore = useApplicationStore();

const hideNotification = () => {
  applicationStore.hideNotification(props.notification);
};

const onAfterLeave = () => {
  // Cleanup notification from store after animation
};

const themeClass = computed(() => {
  const themes: Record<string, string> = {
    primary: 'bg-jello-600 text-white',
    dark: 'bg-gray-800 text-white',
    light: 'bg-white text-gray-800 border border-gray-200',
    warning: 'bg-amber-500 text-white',
    danger: 'bg-red-500 text-white',
    success: 'bg-emerald-500 text-white',
    ghost: 'bg-white text-gray-800 border border-gray-200',
  };
  return themes[props.notification.theme || 'primary'] || themes.primary;
});

const textClass = computed(() => {
  const theme = props.notification.theme || 'primary';
  return ['light', 'ghost'].includes(theme) ? 'text-gray-800' : 'text-white';
});

const focusRingClass = computed(() => {
  const theme = props.notification.theme || 'primary';
  const rings: Record<string, string> = {
    primary: 'focus:ring-jello-400',
    dark: 'focus:ring-gray-400',
    light: 'focus:ring-gray-300',
    warning: 'focus:ring-amber-300',
    danger: 'focus:ring-red-300',
    success: 'focus:ring-emerald-300',
    ghost: 'focus:ring-gray-300',
  };
  return rings[theme] || rings.primary;
});

const iconComponent = computed(() => {
  const theme = props.notification.theme || 'primary';
  const icons: Record<string, typeof CheckCircleIcon> = {
    primary: InformationCircleIcon,
    dark: ExclamationCircleIcon,
    light: InformationCircleIcon,
    warning: ExclamationTriangleIcon,
    danger: ExclamationCircleIcon,
    success: CheckCircleIcon,
    ghost: InformationCircleIcon,
  };
  return icons[theme] || icons.primary;
});

const horizontalAlignClass = computed(() => {
  const position = props.notification.position || 'br';
  const alignments: Record<string, string> = {
    tr: 'items-end',
    tl: 'items-start',
    bl: 'items-start',
    br: 'items-end',
    tc: 'items-center',
    bc: 'items-center',
  };
  return alignments[position] || 'items-end';
});

const verticalAlignClass = computed(() => {
  const position = props.notification.position || 'br';
  const alignments: Record<string, string> = {
    tr: 'items-start',
    tl: 'items-start',
    bl: 'items-end',
    br: 'items-end',
    tc: 'items-start',
    bc: 'items-end',
  };
  return alignments[position] || 'items-end';
});

const containerStyle = computed(() => {
  const position = props.notification.position || 'br';
  const offset = props.notification.yOffset || 0;
  
  const styles: Record<string, string | number> = {
    zIndex: 9999,
  };
  
  // Apply offset based on position (top or bottom)
  if (['tl', 'tr', 'tc'].includes(position)) {
    styles.marginTop = `${offset}px`;
  } else {
    styles.marginBottom = `${offset}px`;
  }
  
  return styles;
});
</script>


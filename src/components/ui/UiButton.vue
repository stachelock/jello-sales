<!-- UiButton.vue -->
<template>
  <button ref="buttonRef" :type="buttonType" :disabled="isDisabled" :class="buttonClasses" @click="onClick" @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave">
    <!-- Leading Icon Area (or Loading Replacement) -->
    <template v-if="props.centerLeadingIcon && !isLabelPresent">
      <div :class="leadingIconClasses">
        <slot name="leading-icon">
          <component v-if="props.icon && !loading" :is="props.icon" :class="iconSizeClass" />
        </slot>
      </div>
    </template>
    <template v-else>
      <div v-if="replaceLeadingIconWithLoading && loading" class="flex items-center justify-center" :class="[leadingIconClasses, !isLabelPresent ? 'h-full w-full' : '']">
        <UiLoading :theme="theme" :size="loadingSize" />
      </div>
      <div v-else-if="hasLeadingIcon" :class="leadingIconClasses">
        <slot name="leading-icon">
          <component v-if="props.icon" :is="props.icon" :class="iconSizeClass" />
        </slot>
      </div>
    </template>

    <!-- Button Content -->
    <span v-if="isLabelPresent" class="flex-1 text-center" :class="[
      { 'truncate max-w-[150px]': truncateLabel },
      { 'mx-auto': !hasLeadingIcon && !props.trailingIcon }
    ]">
      {{ props.label }}
    </span>
    <span v-else-if="(!replaceLeadingIconWithLoading || !loading) && !props.centerLeadingIcon" class="flex" :class="props.centerLabel || (!hasLeadingIcon && !props.trailingIcon) ? 'justify-center items-center flex-1' : 'flex-1'">
      <slot />
    </span>

    <!-- Trailing Icon or Loading -->
    <div v-if="props.trailingLoading && loading" :class="trailingLoadingClasses">
      <UiLoading :theme="theme" :size="props.trailingLoadingSize || 'sm'" />
    </div>
    <div v-else-if="props.trailingIcon" :class="trailingIconClasses">
      <slot name="trailing-icon" />
    </div>

    <!-- Badge Slot -->
    <div class="absolute top-0 right-0 transform translate-x-1/2 -translate-y-1/2">
      <slot name="badge" />
    </div>

    <!-- Overlay Loading (if not replacing the leading icon and not using trailing loading) -->
    <div v-if="loading && !replaceLeadingIconWithLoading && !props.trailingLoading" class="absolute inset-0 flex items-center justify-center bg-opacity-75 bg-white dark:bg-opacity-75 dark:bg-gray-700 rounded z-10">
      <UiLoading :theme="theme" :size="loadingSize" />
      <p v-if="showLoadingTitle">Loading...</p>
    </div>
  </button>
</template>

<script lang="ts" setup>
import { computed, defineAsyncComponent, ref, onMounted, onUnmounted, watch, nextTick, type Component } from 'vue';
import type { ButtonType, RoundedType, Theme } from '@/types/ui';

// Asynchronously load the UiLoading component.
const UiLoading = defineAsyncComponent(() => import('@/components/ui/UiLoading.vue'));

// Define props using the ButtonType interface, with camelCase for corrected props
const props = defineProps<ButtonType & {
  replaceLeadingIconWithLoading?: boolean;
  centerLeadingIcon?: boolean;
  /**
   * Icon component (rendered in leading position) - backward compatible prop
   */
  icon?: Component;
  /**
   * When enabled, shows loading indicator in trailing position instead of overlay
   */
  trailingLoading?: boolean;
  /**
   * Size of the loading indicator when using trailingLoading
   */
  trailingLoadingSize?: string;
  /**
   * Positions trailing loading/icon absolutely at the far right, centered vertically.
   * Useful when you need a chevron-like indicator that swaps with a spinner.
   */
  trailingOverlay?: boolean;
  /**
   * When enabled the button will attempt to automatically choose a contrasting
   * colour theme if its background matches that of its closest non-transparent
   * ancestor. This helps to prevent situations where a filled button "blends"
   * into its surroundings and becomes invisible.
   */
  autoContrast?: boolean;
}>();

// Check if button has a leading icon (either via prop or slot)
const hasLeadingIcon = computed(() => props.leadingIcon || !!props.icon);

// Define the emits.
const emit = defineEmits(['button-click', 'hover-enter', 'hover-leave']);

// Reactive computed properties for loading and the replacement flag.
const loading = computed(() => Boolean(props.loading));
const replaceLeadingIconWithLoading = computed(
  () => props.replaceLeadingIconWithLoading || false
);

// Compute disabled state - also disabled when loading
const isDisabled = computed(() => {
  return props.disabled || loading.value || false;
});

// Compute button type (submit, button, reset) - defaults to 'button'
const buttonType = computed(() => {
  return (props.type as 'submit' | 'button' | 'reset') || 'button';
});

// --------------------------------------------------------
// Automatic theme contrast detection
// --------------------------------------------------------

// Reference to the underlying <button> element so we can inspect computed
// styles once it has been mounted in the DOM.
const buttonRef = ref<HTMLElement | null>(null);

// Internal reactive theme value that may be overridden if we detect the
// button blends into its parent background.
const resolvedTheme = ref<Theme>(props.theme ?? 'primary');

/**
 * Walk up the DOM tree until we discover an element with a non-transparent
 * background colour, returning that colour as an RGB(A) string.
 */
const findParentBackground = (node: HTMLElement | null): string | null => {
  while (node && node !== document.documentElement) {
    const bg = window.getComputedStyle(node).backgroundColor;
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
      return bg;
    }
    node = node.parentElement as HTMLElement | null;
  }
  return null;
};

/**
 * If the filled background colour of the button matches that of its nearest
 * ancestor we switch to an alternative theme (toggling between `primary` and
 * `light`) so that the control remains visible.
 */
const adjustThemeBasedOnBackground = (): void => {
  if (!props.autoContrast) return;
  const el = buttonRef.value;
  if (!el) return;

  const parentBg = findParentBackground(el.parentElement as HTMLElement | null);
  if (!parentBg) return;

  const buttonBg = window.getComputedStyle(el).backgroundColor;

  if (buttonBg === parentBg) {
    resolvedTheme.value = resolvedTheme.value === 'light' ? 'primary' : 'light';
  }
};

onMounted(() => {
  // Wait for the DOM to settle before reading computed styles and inspecting classes.
  nextTick(() => {
    adjustThemeBasedOnBackground();
    detectExternalSpacing();
    // Observe class attribute changes to detect externally supplied spacing utilities.
    const el = buttonRef.value;
    if (el) {
      classObserver = new MutationObserver(() => detectExternalSpacing());
      classObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
    }
  });
});

onUnmounted(() => {
  if (classObserver) {
    classObserver.disconnect();
    classObserver = null;
  }
});

watch(
  () => props.theme,
  (newTheme) => {
    resolvedTheme.value = newTheme || 'primary';
    nextTick(adjustThemeBasedOnBackground);
  },
  { immediate: false }
);

// Public computed theme exposed to the template and other computed props.
const theme = computed(() => resolvedTheme.value);

// Compute loading size with fallback to button size or default to 'md'
const loadingSize = computed(() => props.loadingSize || props.size || 'md');

// ------------------------- Styling Computed Properties -------------------------
// Track whether the parent/consumer has already provided spacing between children
// via Tailwind utilities like `gap-*` or `space-x-*`. If such classes are present
// we avoid adding our default `gap-2` to prevent duplication.
const hasExternalGapOrSpacing = ref(false);
let classObserver: MutationObserver | null = null;

const detectExternalSpacing = (): void => {
  const el = buttonRef.value;
  if (!el) return;
  const className = el.className || '';
  const hasGap = /(^|\s)gap-[^\s]+(\s|$)/.test(className);
  const hasSpaceX = /(^|\s)space-x-[^\s]+(\s|$)/.test(className);
  hasExternalGapOrSpacing.value = hasGap || hasSpaceX;
};


// Compute color classes based on whether the button is outlined or filled.
const colorClass = computed(() => {
  const outlineBaseClasses: Record<string, string> = {
    primary:
      'text-jello-600 border border-jello-600 hover:bg-jello-50 hover:border-jello-400 focus:outline-none focus:ring-2 focus:ring-jello-300 focus:ring-offset-2 focus:ring-offset-gray-50',
    dark: 'text-gray-700 border border-gray-700 hover:bg-gray-50 hover:border-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2 focus:ring-offset-gray-50',
    secondary: 'text-gray-800 border border-gray-300 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2 focus:ring-offset-gray-50',
    light: 'text-gray-800 border border-gray-300 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2 focus:ring-offset-gray-50',
    warning:
      'text-yellow-500 border border-yellow-500 hover:bg-yellow-50 hover:border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-300 focus:ring-offset-2 focus:ring-offset-gray-50',
    danger:
      'text-red-500 border border-red-500 hover:bg-red-50 hover:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-300 focus:ring-offset-2 focus:ring-offset-gray-50',
    success:
      'text-green-500 border border-green-500 hover:bg-green-50 hover:border-green-400 focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-offset-2 focus:ring-offset-gray-50',
    ghost:
      'text-gray-800 border border-transparent bg-transparent hover:text-gray-700 focus:outline-none',
  };

  const filledBaseClasses: Record<string, string> = {
    primary:
      'border border-transparent bg-jello-600 text-white shadow-sm hover:bg-jello-700 focus:outline-none focus:ring-2 focus:ring-jello-500 focus:ring-offset-2 focus:ring-offset-gray-50',
    dark: 'border border-transparent bg-gray-700 text-white shadow-sm hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 focus:ring-offset-gray-50',
    secondary: 'text-gray-800 bg-gray-200 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2 focus:ring-offset-gray-50 border border-gray-300',
    light:
      'text-gray-800 bg-gray-200 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2 focus:ring-offset-gray-50 border border-gray-300',
    warning:
      'border border-transparent bg-yellow-400 text-white shadow-sm hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-offset-2 focus:ring-offset-gray-50',
    danger:
      'border border-transparent bg-red-500 text-white shadow-sm hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2 focus:ring-offset-gray-50',
    success:
      'border border-transparent bg-sales-success text-white shadow-sm hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-gray-50',
    ghost:
      'border border-transparent text-gray-800 bg-transparent hover:text-gray-700 focus:outline-none',
  };

  if (props.outlined) {
    return `${outlineBaseClasses[theme.value] || ''} bg-transparent`;
  } else {
    return filledBaseClasses[theme.value] || '';
  }
});

// Mapping for rounded classes.
const roundedClassMap: Record<RoundedType, string> = {
  square: '',
  rounded: 'rounded',
  'rounded-md': 'rounded-md',
  'rounded-lg': 'rounded-lg',
  'rounded-full': 'rounded-full',
};

// Computed rounded class.
const roundedClass = computed(() => roundedClassMap[props.rounded || 'rounded-md']);

// Mapping for size classes.
const sizeClass = computed(() => {
  const sizeMapping: Record<string, string> = {
    xs: 'p-0.5',
    sm: 'p-1',
    md: 'p-2',
    lg: 'p-3',
    xl: 'p-4',
    '2xl': 'p-5',
  };
  return sizeMapping[props.size || 'md'];
});

// Mapping for text classes.
const textClass = computed(() => {
  const textMapping: Record<string, string> = {
    xs: 'text-xs font-regular',
    sm: 'text-sm font-regular',
    md: 'text-base font-medium',
    lg: 'text-lg font-medium',
    xl: 'text-xl font-medium',
    '2xl': 'text-2xl font-medium',
  };
  return textMapping[props.size || 'sm'];
});

// Icon size classes for the icon prop
const iconSizeClass = computed(() => {
  const sizeMapping: Record<string, string> = {
    xs: 'h-3 w-3',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-5 w-5',
    xl: 'h-6 w-6',
    '2xl': 'h-7 w-7',
  };
  return sizeMapping[props.size || 'md'];
});

// Expanded class if the button is set to be full-width.
const expandedClass = computed(() => (props.expanded ? 'w-full' : ''));

// Check if a label is present.
const isLabelPresent = computed(() => !!props.label && props.label.length > 0);

// Compose the final button classes.
const buttonClasses = computed(() => {
  if (props.customClass) {
    return props.customClass;
  }

  const coreClasses = [
    roundedClass.value,
    sizeClass.value,
    textClass.value,
    expandedClass.value,
    colorClass.value,
    props.disabled ? 'cursor-not-allowed' : 'cursor-pointer',
    'focus:ring-0',
    'relative',
    'flex',
    'items-center',
    'justify-center',
  ];

  const finalClasses = [...coreClasses];

  if (roundedClass.value === 'rounded-full') {
    finalClasses.push('px-1', 'py-1');
  } else {
    finalClasses.push('px-2.5', 'py-2');
  }

  if (props.centerLeadingIcon && !isLabelPresent.value) {
    finalClasses.push('w-full', 'h-full');
  } else {
    if (hasLeadingIcon.value || props.inlineFlex || props.trailingIcon) {
      finalClasses.push('inline-flex');
    }
  }

  return finalClasses.filter(Boolean);
});

// Compute classes for trailing icon/loading placement
const trailingBaseClasses = 'ml-auto flex items-center';
const trailingAbsoluteClasses = 'absolute right-0 top-1/2 -translate-y-1/2 pr-0 flex items-center';
const trailingLoadingClasses = computed(() => props.trailingOverlay ? trailingAbsoluteClasses : trailingBaseClasses);
const trailingIconClasses = computed(() => props.trailingOverlay ? `${trailingAbsoluteClasses} h-5 w-5` : 'ml-2 h-5 w-5 flex items-center');

// Compute classes for the leading icon container.
const leadingIconClasses = computed(() => {
  // Stretch to fill the button when centreing the icon explicitly.
  if (props.centerLeadingIcon && !isLabelPresent.value) {
    return 'absolute inset-0 flex items-center justify-center w-full h-full';
  }
  if (props.centerLeadingIcon) {
    return 'h-full flex items-center justify-center';
  }

  // Icon-only button: centre the icon but let it define its own dimensions.
  if (!isLabelPresent.value && hasLeadingIcon.value) {
    return 'flex items-center justify-center';
  }

  // Icon + label: fixed size container with small negative margin for
  // alignment, and ensure a minimum spacing to the right when no external
  // spacing is provided by consumers.
  if (hasLeadingIcon.value) {
    const base = '-ml-0.5 h-5 w-5 flex items-center justify-center';
    if (!hasExternalGapOrSpacing.value) {
      return `${base} mr-2`;
    }
    return base;
  }

  return '';
});

// ------------------------- Event Handlers -------------------------

const onClick = (event: MouseEvent): void => {
  // Prevent click while loading
  if (loading.value) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  emit('button-click');
};

const onMouseEnter = (): void => {
  emit('hover-enter');
};

const onMouseLeave = (): void => {
  emit('hover-leave');
};

// Optional flag to show a "Loading..." text.
const showLoadingTitle = props.showLoadingTitle || false;
</script>

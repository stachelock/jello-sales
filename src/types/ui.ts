import { FunctionalComponent, HTMLAttributes, VNodeProps } from 'vue';

export type Theme = 'primary' | 'dark' | 'light' | 'warning' | 'danger' | 'success' | 'ghost' | 'secondary';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type ButtonIconSize = 'xs' | 'sm' | 'md' | 'lg';
export type BadgeSize = 'xs' | 'sm' | 'md' | 'lg';
export type RadialProgressBarSize = BadgeSize;
export type RoundedType = 'square' | 'rounded' | 'rounded-md' | 'rounded-lg' | 'rounded-full';
export type UploadStatusType = 'empty' | 'loading' | 'uploaded' | 'error' | 'inherited';

export type ButtonType = {
    customClass?: string | string[];
    value?: string;
    label?: string;
    showLabel?: boolean,
    type?: string;
    size?: string;
    theme?: Theme;
    loadingSize?: ButtonIconSize;
    rounded?: RoundedType;
    leadingIcon?: boolean;
    leadingIconComponent?: FunctionalComponent<HTMLAttributes & VNodeProps, {}, any>;
    leadingIconComponentSize?: ButtonIconSize;
    leadingIconComponentProps?: {
        customClass: string;
        [key: string]: any;
    };
    replaceLeadingIconWithLoading?: boolean;
    trailingIcon?: boolean;
    trailingIconComponent?: FunctionalComponent<HTMLAttributes & VNodeProps, {}, any>;
    trailingIconComponentSize?: ButtonIconSize;
    trailingLoading?: boolean;
    trailingLoadingSize?: ButtonIconSize;
    disabled?: boolean;
    loading?: boolean;
    showLoadingTitle?: boolean;
    expanded?: boolean;
    outlined?: boolean;
    inlineFlex?: boolean;
    id?: string | number;
    centerLabel?: boolean;
    truncateLabel?: boolean;
};

export type BadgeType = {
    shape?: string;
    size?: BadgeSize;
    theme?: Theme;
};


/**
 * Application Store for jelloSalesLink
 * Handles notifications, alerts, and app-wide UI state
 */
import { defineStore } from 'pinia';

/**
 * Generate a short unique ID for notifications
 */
function generateShortId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
}

// Types
export type AlertType = 'error' | 'info' | 'warning' | 'success';
export type Position = 'tr' | 'tl' | 'bl' | 'br' | 'tc' | 'bc';
export type Theme = 'primary' | 'dark' | 'light' | 'warning' | 'danger' | 'success' | 'ghost';

export interface NotificationParams {
  title: string;
  message: string;
  theme?: Theme;
  position?: Position;
  autoClose?: boolean;
  timeout?: number;
  isOpen?: boolean;
  id?: string;
}

export interface NotificationState extends NotificationParams {
  isOpen: boolean;
  createdAt: number;
  yOffset: number;
}

interface AlertInterface {
  show: boolean;
  type: AlertType;
  text: string;
}

interface ApplicationStateInterface {
  alert: AlertInterface;
  notifications: NotificationState[];
  isLoading: boolean;
}

const NOTIFICATION_HEIGHT = 80; // Approximate notification height in pixels
const NOTIFICATION_SPACING = 12; // Spacing between notifications

const initialState = (): ApplicationStateInterface => ({
  alert: {
    show: false,
    type: 'info',
    text: '',
  },
  notifications: [],
  isLoading: false,
});

export const useApplicationStore = defineStore({
  id: 'application',
  state: initialState,
  
  getters: {
    activeNotifications: (state) => state.notifications.filter(n => n.isOpen),
    
    getNotificationsByPosition: (state) => (position: Position): NotificationState[] => {
      return state.notifications.filter(n => n.isOpen && n.position === position);
    },
  },
  
  actions: {
    /**
     * Show a notification toast
     */
    showNotification(notification: NotificationParams): string {
      const id = notification.id || generateShortId();
      const position = notification.position || 'br';
      
      // Calculate yOffset based on existing notifications in the same position
      const existingInPosition = this.notifications.filter(
        n => n.isOpen && n.position === position
      );
      const yOffset = existingInPosition.length * (NOTIFICATION_HEIGHT + NOTIFICATION_SPACING);
      
      const finalNotification: NotificationState = {
        title: notification.title || '',
        message: notification.message || '',
        theme: notification.theme || 'primary',
        position,
        autoClose: notification.autoClose !== false,
        timeout: notification.timeout || 3000,
        isOpen: true,
        id,
        createdAt: Date.now(),
        yOffset,
      };
      
      this.notifications.push(finalNotification);
      
      // Auto-close after timeout
      if (finalNotification.autoClose) {
        setTimeout(() => {
          this.hideNotification(finalNotification);
        }, finalNotification.timeout);
      }
      
      return id;
    },
    
    /**
     * Hide a notification
     */
    hideNotification(notification: NotificationState | { id?: string }): void {
      const index = this.notifications.findIndex(n => n.id === notification.id);
      if (index !== -1) {
        this.notifications[index].isOpen = false;
        // Recalculate offsets for remaining notifications
        this.recalculateOffsets();
      }
    },
    
    /**
     * Clear all notifications
     */
    clearAllNotifications(): void {
      this.notifications.forEach(n => n.isOpen = false);
      this.notifications = [];
    },
    
    /**
     * Recalculate y-offsets for all open notifications
     */
    recalculateOffsets(): void {
      const positions: Position[] = ['tr', 'tl', 'bl', 'br', 'tc', 'bc'];
      
      positions.forEach(position => {
        const notificationsInPosition = this.notifications.filter(
          n => n.isOpen && n.position === position
        );
        
        notificationsInPosition.forEach((notification, index) => {
          notification.yOffset = index * (NOTIFICATION_HEIGHT + NOTIFICATION_SPACING);
        });
      });
    },
    
    /**
     * Show an alert
     */
    showAlert(type: AlertType, text: string): void {
      this.alert = {
        show: true,
        type,
        text,
      };
    },
    
    /**
     * Hide the alert
     */
    hideAlert(): void {
      this.alert.show = false;
    },
    
    /**
     * Set loading state
     */
    setLoading(loading: boolean): void {
      this.isLoading = loading;
    },
    
    /**
     * Convenience method: Show success notification
     */
    success(title: string, message: string = ''): string {
      return this.showNotification({
        title,
        message,
        theme: 'success',
        position: 'br',
      });
    },
    
    /**
     * Convenience method: Show error notification
     */
    error(title: string, message: string = ''): string {
      return this.showNotification({
        title,
        message,
        theme: 'danger',
        position: 'br',
        timeout: 5000,
      });
    },
    
    /**
     * Convenience method: Show warning notification
     */
    warning(title: string, message: string = ''): string {
      return this.showNotification({
        title,
        message,
        theme: 'warning',
        position: 'br',
      });
    },
    
    /**
     * Convenience method: Show info notification
     */
    info(title: string, message: string = ''): string {
      return this.showNotification({
        title,
        message,
        theme: 'primary',
        position: 'br',
      });
    },
    
    /**
     * Reset state
     */
    reset(): void {
      const state = initialState();
      this.alert = state.alert;
      this.notifications = state.notifications;
      this.isLoading = state.isLoading;
    },
  },
});


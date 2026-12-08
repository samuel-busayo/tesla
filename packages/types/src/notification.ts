// Notification types

export type NotificationType = 'EMAIL' | 'IN_APP' | 'SMS';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'READ';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  status: NotificationStatus;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  readAt?: string;
  sentAt?: string;
  createdAt: string;
}

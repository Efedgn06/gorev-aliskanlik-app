export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'doing' | 'done';
  priority: string;
  dueDate: string;
  category: string;
  isTrashed?: boolean;
  completedAt?: string;
  notifyEnabled?: boolean;
  notificationSent?: boolean;
}
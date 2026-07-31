export type Priority = 'low' | 'medium' | 'high';

export interface Todo {
  id: number;
  title: string;
  notes: string | null;
  emoji: string | null;
  tags: string[];
  priority: Priority;
  due_date: string | null;
  completed: number; // 0 | 1
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Stats {
  total: number;
  done: number;
  pending: number;
}

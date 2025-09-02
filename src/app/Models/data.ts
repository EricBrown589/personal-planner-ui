export interface Task {
  id?: number;
  title: string;
  description?: string;
  is_recurring?: boolean;
  recurrence_type?: 'daily' | 'weekly';
  is_completed?: boolean;
  due_date?: string;
  start_time?: string;
  end_time?: string;
  time_tracked_seconds?: number;
}

export interface Event {
  id?: number;
  title: string;
  description?: string;
  start_time: string;
  end_time?: string; // <-- Made optional
}

// By using a discriminated union for JournalEntry, we gain full type safety.
// TypeScript can now infer the shape of the `content` object based on the
// `entry_type` property, preventing runtime errors and improving autocompletion.

interface BaseJournalEntry {
  id?: number;
  timestamp: string;
}

export interface MealJournalEntry extends BaseJournalEntry {
  entry_type: 'meal';
  content: { food: string };
}

export interface SleepJournalEntry extends BaseJournalEntry {
  entry_type: 'sleep';
  content: { sleep_time: string; wake_time: string };
}

export interface MoodJournalEntry extends BaseJournalEntry {
  entry_type: 'mood';
  content: { mood: string };
}

export type JournalEntry = MealJournalEntry | SleepJournalEntry | MoodJournalEntry;
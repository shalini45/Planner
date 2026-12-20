export type Priority = 'low' | 'medium' | 'high';
export type Color = 'sage' | 'sky' | 'peach' | 'lilac' | 'rose' | 'sand';
export type Mood = '' | 'great' | 'good' | 'okay' | 'low' | 'rough';

export interface Task { id: number; title: string; description: string; category: string; tags: string[]; priority: Priority; due_date: string; start_time: string; completed_on: string }
export interface Event { id: number; title: string; description: string; category: string; date: string; start_time: string; end_time: string }
export interface Habit { id: number; name: string; icon: string; color: Color; days: number[]; start_date: string }
export interface HabitLog { habit_id: number; date: string }
export interface Goal { id: number; title: string; description: string; category: string; start_date: string; target_date: string; progress: number; status: 'active' | 'paused' | 'achieved'; notes: string }
export interface Milestone { id: number; goal_id: number; title: string; due_date: string; done: boolean }
export interface Journal { id: number; date: string; mood: Mood; went_well: string; improve: string; gratitude: string; lessons: string; tomorrow: string }
export interface Line { text: string; done: boolean }
export interface Plan { id: number; kind: 'week' | 'month'; period: string; priorities: Line[]; goals: Line[]; reflection: string; wins: string; improvements: string }
export interface ImportantDate { id: number; title: string; date: string; note: string }
export interface Transaction { id: number; date: string; type: 'income' | 'expense'; amount: number; category: string; note: string }
export interface Health { id: number; date: string; water: number; sleep_hours: number; exercise_minutes: number; workout: string; weight: number }
export interface User { name: string; email: string; currency: string; monthly_budget: number; water_goal: number }

export interface Data {
  user: User; tasks: Task[]; events: Event[]; habits: Habit[]; habit_logs: HabitLog[]; goals: Goal[];
  milestones: Milestone[]; journal: Journal[]; plans: Plan[]; important_dates: ImportantDate[];
  transactions: Transaction[]; health: Health[];
}

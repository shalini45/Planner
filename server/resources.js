// Validation rules for every user-owned resource. The CRUD routes are generated from this.
import { z } from 'zod';

const isRealDate = (s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isRealDate, 'Invalid date');
const optDate = z.union([date, z.literal('')]).default('');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const optTime = z.union([time, z.literal('')]).default('');
const title = z.string().trim().min(1, 'Required').max(200);
const short = z.string().trim().max(60).default('');
const long = z.string().max(10000).default('');
const lines = z.array(z.object({ text: z.string().max(300), done: z.boolean() })).max(30).default([]);

export const resources = {
  tasks: {
    json: ['tags'],
    schema: z.object({
      title, description: long, category: short,
      tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
      priority: z.enum(['low', 'medium', 'high']).default('medium'),
      due_date: optDate, start_time: optTime, completed_on: optDate,
    }),
  },
  events: {
    schema: z.object({ title, description: long, category: short, date, start_time: time, end_time: time }),
    check: (v) => (v.end_time > v.start_time ? null : 'End time must be after start time'),
  },
  habits: {
    json: ['days'],
    schema: z.object({
      name: title, icon: short, color: z.enum(['sage', 'sky', 'peach', 'lilac', 'rose', 'sand']).default('sage'),
      days: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one day').max(7),
      start_date: date,
    }),
  },
  goals: {
    schema: z.object({
      title, description: long,
      category: z.enum(['personal', 'career', 'health', 'financial', 'learning', 'relationships']).default('personal'),
      start_date: optDate, target_date: optDate,
      progress: z.number().int().min(0).max(100).default(0),
      status: z.enum(['active', 'paused', 'achieved']).default('active'),
      notes: long,
    }),
    check: (v) => (v.start_date && v.target_date && v.target_date < v.start_date
      ? 'Target date is before the start date' : null),
  },
  milestones: {
    parent: { field: 'goal_id', table: 'goals' },
    bool: ['done'],
    schema: z.object({ goal_id: z.number().int(), title, due_date: optDate, done: z.boolean().default(false) }),
  },
  important_dates: { schema: z.object({ title, date, note: long }) },
  transactions: {
    schema: z.object({
      date, type: z.enum(['income', 'expense']), amount: z.number().positive().max(1e12),
      category: z.string().trim().min(1).max(60), note: long,
    }),
  },
};

// Records addressed by a natural key and saved with PUT (create or replace).
export const keyed = {
  journal: {
    keys: ['date'],
    schema: z.object({
      date, mood: z.enum(['', 'great', 'good', 'okay', 'low', 'rough']).default(''),
      went_well: long, improve: long, gratitude: long, lessons: long, tomorrow: long,
    }),
  },
  plans: {
    keys: ['kind', 'period'],
    json: ['priorities', 'goals'],
    schema: z.object({
      kind: z.enum(['week', 'month']),
      period: z.union([date, z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)]),
      priorities: lines, goals: lines, reflection: long, wins: long, improvements: long,
    }),
  },
  health: {
    keys: ['date'],
    schema: z.object({
      date, water: z.number().int().min(0).max(50).default(0),
      sleep_hours: z.number().min(0).max(24).default(0),
      exercise_minutes: z.number().int().min(0).max(1440).default(0),
      workout: long, weight: z.number().min(0).max(500).default(0),
    }),
  },
};

import { Injectable } from '@angular/core';
import { Habit } from '../models/habit.model';
import { FrequencyService } from './frequency.service';

@Injectable({ providedIn: 'root' })
export class HabitService {
  private key = 'habits';

  constructor(private frequencyService: FrequencyService) {}

  getCurrentPeriodCompletions(habit: Habit): number {
    const freq = this.frequencyService.getById(habit.frequency);
    const interval = freq ? freq.daysInterval : (habit.frequency === 'weekly' ? 7 : 1);
    const now = new Date();

    if (interval === 1) {
      const todayStr = now.toISOString().split('T')[0];
      return habit.completedDates.filter(d => {
        const dateStr = d.includes('T') ? d.split('T')[0] : d;
        return dateStr === todayStr;
      }).length;
    }

    const limitTime = now.getTime() - (interval * 24 * 60 * 60 * 1000);
    return habit.completedDates.filter(d => {
      const time = new Date(d).getTime();
      return !isNaN(time) && time >= limitTime;
    }).length;
  }

  isPeriodCompleted(habit: Habit): boolean {
    const target = habit.targetPerPeriod || 1;
    return this.getCurrentPeriodCompletions(habit) >= target;
  }

  getPeriodPercent(habit: Habit): number {
    const current = this.getCurrentPeriodCompletions(habit);
    const target = habit.targetPerPeriod || 1;
    return Math.min(100, Math.round((current / target) * 100));
  }

  getRate(habit: Habit): number {
    const freq = this.frequencyService.getById(habit.frequency);
    const interval = freq ? freq.daysInterval : (habit.frequency === 'weekly' ? 7 : 1);
    const target = habit.targetPerPeriod || 1;
    const expectedPerMonth = (30 / interval) * target;
    return Math.min(100, Math.round((habit.completedDates.length / expectedPerMonth) * 100));
  }

  getAll(): Habit[] {
    return JSON.parse(localStorage.getItem(this.key) || '[]');
  }

  add(habit: Habit): void {
    const habits = this.getAll();
    habits.push(habit);
    localStorage.setItem(this.key, JSON.stringify(habits));
  }

  update(updated: Habit): void {
    const habits = this.getAll().map(h => h.id === updated.id ? updated : h);
    localStorage.setItem(this.key, JSON.stringify(habits));
  }

  delete(id: string): void {
    const habits = this.getAll().filter(h => h.id !== id);
    localStorage.setItem(this.key, JSON.stringify(habits));
  }

  isFrequencyInUse(frequencyId: string): boolean {
    return this.getAll().some(h => h.frequency === frequencyId);
  }
}
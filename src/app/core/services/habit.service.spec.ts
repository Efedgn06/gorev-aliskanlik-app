import { TestBed } from '@angular/core/testing';
import { HabitService } from './habit.service';
import { Habit } from '../models/habit.model';

describe('HabitService', () => {
  let service: HabitService;
  const key = 'habits';

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(HabitService);
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return empty array when localStorage is empty', () => {
    expect(service.getAll()).toEqual([]);
  });

  it('should add habit and save to localStorage', () => {
    const habit: Habit = {
      id: '1',
      name: 'Read Books',
      frequency: 'daily',
      completedDates: []
    };

    service.add(habit);

    const habits = service.getAll();
    expect(habits.length).toBe(1);
    expect(habits[0]).toEqual(habit);

    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    expect(stored).toEqual([habit]);
  });

  it('should update habit in localStorage', () => {
    const habit: Habit = {
      id: '1',
      name: 'Read Books',
      frequency: 'daily',
      completedDates: []
    };

    service.add(habit);

    const updated: Habit = { ...habit, completedDates: ['2026-06-18'] };
    service.update(updated);

    const habits = service.getAll();
    expect(habits[0].completedDates).toEqual(['2026-06-18']);
  });

  it('should delete habit from localStorage', () => {
    const habit1: Habit = {
      id: '1',
      name: 'Read Books',
      frequency: 'daily',
      completedDates: []
    };
    const habit2: Habit = {
      id: '2',
      name: 'Drink Water',
      frequency: 'daily',
      completedDates: []
    };

    service.add(habit1);
    service.add(habit2);

    service.delete('1');

    const habits = service.getAll();
    expect(habits.length).toBe(1);
    expect(habits[0].id).toBe('2');
  });
});

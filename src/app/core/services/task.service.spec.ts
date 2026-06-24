import { TestBed } from '@angular/core/testing';
import { TaskService } from './task.service';
import { Task } from '../models/task.model';

describe('TaskService', () => {
  let service: TaskService;
  const key = 'tasks';

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TaskService);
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

  it('should add task and save to localStorage', () => {
    const task: Task = {
      id: '1',
      title: 'Test Task',
      description: 'Test Desc',
      status: 'todo',
      priority: 'low',
      dueDate: '2026-06-18',
      category: 'kişisel'
    };

    service.add(task);

    const tasks = service.getAll();
    expect(tasks.length).toBe(1);
    expect(tasks[0]).toEqual(task);

    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    expect(stored).toEqual([task]);
  });

  it('should update task in localStorage', () => {
    const task: Task = {
      id: '1',
      title: 'Test Task',
      description: 'Test Desc',
      status: 'todo',
      priority: 'low',
      dueDate: '2026-06-18',
      category: 'kişisel'
    };

    service.add(task);

    const updated: Task = { ...task, title: 'Updated Task', status: 'done' };
    service.update(updated);

    const tasks = service.getAll();
    expect(tasks[0].title).toBe('Updated Task');
    expect(tasks[0].status).toBe('done');
  });

  it('should delete task from localStorage', () => {
    const task1: Task = {
      id: '1',
      title: 'Task 1',
      description: '',
      status: 'todo',
      priority: 'low',
      dueDate: '',
      category: 'kişisel'
    };
    const task2: Task = {
      id: '2',
      title: 'Task 2',
      description: '',
      status: 'todo',
      priority: 'low',
      dueDate: '',
      category: 'iş'
    };

    service.add(task1);
    service.add(task2);

    service.delete('1');

    const tasks = service.getAll();
    expect(tasks.length).toBe(1);
    expect(tasks[0].id).toBe('2');
  });
});

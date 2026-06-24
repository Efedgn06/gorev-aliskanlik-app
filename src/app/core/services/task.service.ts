import { Injectable } from '@angular/core';
import { Task } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private key = 'tasks';

  constructor() {
    this.migrateLegacyData();
  }

  private migrateLegacyData(): void {
    const tasks = this.readAllFromStorage();
    let migrated = false;
    tasks.forEach(t => {
      // Migrate categories
      if (t.category === 'iş') { t.category = 'İş'; migrated = true; }
      else if (t.category === 'okul') { t.category = 'Okul'; migrated = true; }
      else if (t.category === 'kişisel') { t.category = 'Kişisel'; migrated = true; }
      else if (t.category === 'sağlık') { t.category = 'Sağlık'; migrated = true; }
      else if (t.category === 'finans') { t.category = 'Finans'; migrated = true; }

      // Migrate priorities
      if (t.priority === 'low') { t.priority = 'Düşük'; migrated = true; }
      else if (t.priority === 'medium') { t.priority = 'Orta'; migrated = true; }
      else if (t.priority === 'high') { t.priority = 'Yüksek'; migrated = true; }
    });

    if (migrated) {
      this.writeAllToStorage(tasks);
    }
  }

  private readAllFromStorage(): Task[] {
    return JSON.parse(localStorage.getItem(this.key) || '[]');
  }

  private writeAllToStorage(tasks: Task[]): void {
    localStorage.setItem(this.key, JSON.stringify(tasks));
  }

  getAll(): Task[] {
    return this.readAllFromStorage().filter(t => !t.isTrashed);
  }

  getTrashedTasks(): Task[] {
    return this.readAllFromStorage().filter(t => !!t.isTrashed);
  }

  add(task: Task): void {
    const tasks = this.readAllFromStorage();
    tasks.push(task);
    this.writeAllToStorage(tasks);
  }

  update(updated: Task): void {
    const tasks = this.readAllFromStorage().map(t => t.id === updated.id ? updated : t);
    this.writeAllToStorage(tasks);
  }

  delete(id: string): void {
    this.hardDelete(id);
  }

  moveToTrash(task: Task): void {
    task.isTrashed = true;
    this.update(task);
  }

  hardDelete(id: string): void {
    const tasks = this.readAllFromStorage().filter(t => t.id !== id);
    this.writeAllToStorage(tasks);
  }

  emptyTrash(): void {
    const tasks = this.readAllFromStorage().filter(t => !t.isTrashed);
    this.writeAllToStorage(tasks);
  }

  updateCategoryName(oldName: string, newName: string): void {
    const tasks = this.readAllFromStorage().map(t => {
      if (t.category === oldName) {
        t.category = newName;
      }
      return t;
    });
    this.writeAllToStorage(tasks);
  }

  updatePriorityName(oldName: string, newName: string): void {
    const tasks = this.readAllFromStorage().map(t => {
      if (t.priority === oldName) {
        t.priority = newName;
      }
      return t;
    });
    this.writeAllToStorage(tasks);
  }

  reassignCategory(oldName: string, fallbackName: string): void {
    const tasks = this.readAllFromStorage().map(t => {
      if (t.category === oldName) {
        t.category = fallbackName;
      }
      return t;
    });
    this.writeAllToStorage(tasks);
  }

  reassignPriority(oldName: string, fallbackName: string): void {
    const tasks = this.readAllFromStorage().map(t => {
      if (t.priority === oldName) {
        t.priority = fallbackName;
      }
      return t;
    });
    this.writeAllToStorage(tasks);
  }

  isCategoryInUse(name: string): boolean {
    return this.readAllFromStorage().some(t => t.category === name);
  }

  isPriorityInUse(name: string): boolean {
    return this.readAllFromStorage().some(t => t.priority === name);
  }
}
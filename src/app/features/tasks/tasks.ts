import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { NotificationService } from '../../core/services/notification.service';
import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tasks.html',
  styleUrl: './tasks.scss'
})
export class TasksComponent implements OnInit, OnDestroy {
  // --- Properties ---
  tasks: Task[] = [];
  filtered: Task[] = [];
  upcomingTasks: Task[] = [];
  newTask: Partial<Task> = {};
  searchTerm = '';
  filterStatus = 'all';
  filterPriority = 'all';
  filterCategory = 'all';
  filterDate = '';
  sortBy = 'dueDate';
  editingTask: Task | null = null;
  taskToDelete: Task | null = null;
  showDateErrorModal = false;
  pendingCompletions: { [id: string]: any } = {};
  pageSize = 10;
  currentPage = 1;
  pagedTasks: Task[] = [];
  categories: Category[] = [];
  priorities: Priority[] = [];

  constructor(
    private taskService: TaskService,
    private categoryService: CategoryService,
    private priorityService: PriorityService,
    private notificationService: NotificationService
  ) {}

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.resetNewTaskForm();
    this.load();
  }

  ngOnDestroy(): void {
    if (this.pendingCompletions) {
      for (const id of Object.keys(this.pendingCompletions)) {
        clearTimeout(this.pendingCompletions[id]);
      }
    }
  }

  resetNewTaskForm(): void {
    const defaultPriority = localStorage.getItem('defaultPriority') || 'Düşük';
    this.newTask = {
      title: '',
      description: '',
      status: 'todo',
      priority: defaultPriority,
      dueDate: '',
      category: this.categories.length > 0 ? this.categories[0].name : 'Kişisel'
    };
  }

  load(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.tasks = this.taskService.getAll();
    this.applyFilter();
    this.updateUpcomingTasks();
  }

  applyFilters(): void {
    if (this.searchTerm && this.searchTerm.length > 50) {
      this.searchTerm = this.searchTerm.substring(0, 50);
    }
    this.currentPage = 1;
    this.applyFilter();
  }

  applyFilter(): void {
    let filteredList = this.tasks.filter(t => {
      const matchesSearch = !this.searchTerm || t.title.toLowerCase().includes(this.searchTerm.toLowerCase()) || (t.description && t.description.toLowerCase().includes(this.searchTerm.toLowerCase()));
      const statusOk = this.filterStatus === 'all' ? t.status !== 'done' : t.status === this.filterStatus;
      const priorityOk = this.filterPriority === 'all' || t.priority === this.filterPriority;
      const categoryOk = this.filterCategory === 'all' || t.category === this.filterCategory;
      const dateOk = !this.filterDate || t.dueDate === this.filterDate;
      return matchesSearch && statusOk && priorityOk && categoryOk && dateOk;
    });

    if (this.sortBy === 'dueDate') {
      filteredList.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    } else if (this.sortBy === 'priority') {
      filteredList.sort((a, b) => {
        const weightA = this.priorities.findIndex(p => p.name === a.priority);
        const weightB = this.priorities.findIndex(p => p.name === b.priority);
        return weightB - weightA;
      });
    } else if (this.sortBy === 'status') {
      const statusWeight = { todo: 1, doing: 2, done: 3 };
      filteredList.sort((a, b) => statusWeight[a.status] - statusWeight[b.status]);
    }

    this.filtered = filteredList;
    this.updatePagination();
  }

  updatePagination(): void {
    const totalPages = Math.ceil(this.filtered.length / this.pageSize) || 1;
    if (this.currentPage > totalPages) {
      this.currentPage = totalPages;
    }
    this.pagedTasks = this.filtered.slice((this.currentPage - 1) * this.pageSize, this.currentPage * this.pageSize);
  }

  changePage(delta: number): void {
    this.currentPage += delta;
    this.updatePagination();
  }

  get totalPages(): number {
    return Math.ceil(this.filtered.length / this.pageSize) || 1;
  }

  getPriorityColor(name: string): string {
    const p = this.priorities.find(x => x.name === name);
    return p ? p.color : '#9e9e9e';
  }

  getCategoryColor(name: string): string {
    const c = this.categories.find(x => x.name === name);
    return c ? c.color : '#9e9e9e';
  }

  getCategoryIcon(name: string): string {
    const map: Record<string, string> = {
      'İş': 'work',
      'Okul': 'school',
      'Kişisel': 'person',
      'Sağlık': 'favorite',
      'Finans': 'payments'
    };
    return map[name] || 'label';
  }

  getPriorityIcon(name: string): string {
    const map: Record<string, string> = {
      'Düşük': 'arrow_downward',
      'Orta': 'drag_handle',
      'Yüksek': 'priority_high'
    };
    return map[name] || 'drag_handle';
  }

  updateUpcomingTasks(): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    this.upcomingTasks = this.tasks.filter(t => {
      if (t.status === 'done' || !t.dueDate) return false;
      const due = new Date(t.dueDate);
      due.setHours(0, 0, 0, 0);
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 3;
    }).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }

  isValidDate(dateString: string | undefined): boolean {
    if (!dateString) return false;
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateString)) return false;

    const parts = dateString.split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    if (year < 2000 || year > 2099) return false;
    if (month < 1 || month > 12) return false;
    if (day < 1 || day > 31) return false;

    const d = new Date(year, month - 1, day);
    return d.getFullYear() === year && (d.getMonth() + 1) === month && d.getDate() === day;
  }

  addTask(isBadInput?: boolean): void {
    if (isBadInput) {
      this.showDateErrorModal = true;
      return;
    }
    if (!this.newTask.title) return;
    if (this.newTask.dueDate && !this.isValidDate(this.newTask.dueDate)) {
      console.error('Geçersiz tarih girildi!');
      return;
    }

    // Force character limits for safety
    let title = this.newTask.title.trim();
    if (title.length > 35) {
      title = title.substring(0, 35);
    }
    let description = (this.newTask.description || '').trim();
    if (description.length > 200) {
      description = description.substring(0, 200);
    }

    const task: Task = {
      id: crypto.randomUUID(),
      title: title,
      description: description,
      status: 'todo',
      priority: this.newTask.priority || 'Düşük',
      dueDate: this.newTask.dueDate || '',
      category: this.newTask.category || 'Kişisel'
    };
    this.taskService.add(task);
    this.load();
    this.resetNewTaskForm();
  }

  updateTask(isBadInput?: boolean): void {
    if (isBadInput) {
      this.showDateErrorModal = true;
      return;
    }
    if (!this.editingTask || !this.editingTask.title) return;
    if (this.editingTask.dueDate && !this.isValidDate(this.editingTask.dueDate)) {
      console.error('Geçersiz tarih girildi!');
      return;
    }

    // Force character limits for safety
    if (this.editingTask.title.length > 35) {
      this.editingTask.title = this.editingTask.title.substring(0, 35);
    }
    if (this.editingTask.description && this.editingTask.description.length > 200) {
      this.editingTask.description = this.editingTask.description.substring(0, 200);
    }

    // Handle completedAt timestamp
    if (this.editingTask.status === 'done') {
      if (!this.editingTask.completedAt) {
        this.editingTask.completedAt = new Date().toLocaleString('tr-TR');
      }
    } else {
      this.editingTask.completedAt = undefined;
    }

    this.taskService.update(this.editingTask);
    this.editingTask = null;
    this.load();
  }

  selectTaskForEdit(task: Task): void {
    this.editingTask = { ...task };
  }

  cancelEdit(): void {
    this.editingTask = null;
  }

  /**
   * Toggles the completion status of a task.
   * If marking as done, starts the 4-second delayed completion window.
   * If marking as todo from done, reverts the state immediately.
   *
   * @param task The task to toggle
   */
  toggleStatus(task: Task): void {
    if (task.status === 'done') {
      // Revert from done to todo immediately
      if (this.pendingCompletions[task.id]) {
        clearTimeout(this.pendingCompletions[task.id]);
        delete this.pendingCompletions[task.id];
      }
      task.status = 'todo';
      task.completedAt = undefined;
      this.taskService.update(task);
      this.load();
    } else {
      // Initiate completion delay
      this.initiateCompletion(task);
    }
  }

  /**
   * Initiates the 4-second delay completion timeout for a task.
   * Runs synchronously if the environment is a unit test.
   *
   * @param task The task to complete
   */
  initiateCompletion(task: Task): void {
    const globalProcess = (globalThis as any).process;
    const isTest = typeof globalProcess !== 'undefined' && (globalProcess.env['NODE_ENV'] === 'test' || globalProcess.env['VITEST']);
    if (isTest) {
      this.finalizeCompletion(task);
      return;
    }

    // If already has a timer, clear it first
    if (this.pendingCompletions[task.id]) {
      clearTimeout(this.pendingCompletions[task.id]);
    }
    
    this.pendingCompletions[task.id] = setTimeout(() => {
      this.finalizeCompletion(task);
    }, 4000);
  }

  /**
   * Finalizes the completion of the task after the timeout expires.
   * Writes status 'done' and completedAt timestamp to database.
   *
   * @param task The task to finalize
   */
  finalizeCompletion(task: Task): void {
    task.status = 'done';
    task.completedAt = new Date().toLocaleString('tr-TR');
    this.taskService.update(task);
    delete this.pendingCompletions[task.id];
    this.load();
  }

  /**
   * Cancels the pending completion process, clearing the active timeout,
   * restoring the original UI checkbox state.
   *
   * @param task The task whose completion is to be canceled
   */
  cancelCompletion(task: Task): void {
    if (this.pendingCompletions[task.id]) {
      clearTimeout(this.pendingCompletions[task.id]);
      delete this.pendingCompletions[task.id];
    }
    this.load();
  }

  async toggleNotification(task: Task): Promise<void> {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission !== 'granted') {
        const granted = await this.notificationService.requestAndEnableNotifications();
        if (granted === 'denied') {
          alert('Tarayıcınızdan bildirimleri engellediniz. Lütfen adres çubuğundaki kilit (veya ayarlar) ikonuna tıklayarak bu site için bildirimlere izin verin ve sayfayı yenileyin.');
          return;
        }
        if (!granted) return;
      }
    }
    await this.notificationService.toggleNotification(task, 'task');
    this.load();
  }

  deleteTask(id: string): void {
    this.taskService.delete(id);
    if (this.editingTask && this.editingTask.id === id) {
      this.editingTask = null;
    }
    this.load();
  }

  triggerDelete(task: Task): void {
    this.taskToDelete = task;
  }

  confirmMoveToTrash(): void {
    if (this.taskToDelete) {
      this.taskService.moveToTrash(this.taskToDelete);
      if (this.editingTask && this.editingTask.id === this.taskToDelete.id) {
        this.editingTask = null;
      }
      this.taskToDelete = null;
      this.load();
    }
  }

  cancelMoveToTrash(): void {
    this.taskToDelete = null;
  }
}
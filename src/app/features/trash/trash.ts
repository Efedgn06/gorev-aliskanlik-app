import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Task } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';

@Component({
  selector: 'app-trash',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './trash.html',
  styleUrl: './trash.scss'
})
export class TrashComponent implements OnInit {
  // --- Properties ---
  trashedTasks: Task[] = [];
  permanentTaskToDelete: Task | null = null;
  categories: Category[] = [];
  priorities: Priority[] = [];

  pageSize = 10;
  currentPage = 1;
  pagedTrashedTasks: Task[] = [];
  showEmptyTrashModal = false;

  searchTerm = '';
  filteredTrashedTasks: Task[] = [];

  constructor(
    private taskService: TaskService,
    private categoryService: CategoryService,
    private priorityService: PriorityService
  ) {}

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.load();
  }

  /**
   * Loads all trashed tasks and categories/priorities configurations,
   * then updates the active filtered trash list.
   */
  load(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.trashedTasks = this.taskService.getTrashedTasks();
    this.filterList();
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

  /**
   * Restores a trashed task back to active status.
   *
   * @param task The task to restore
   */
  restoreTask(task: Task): void {
    task.isTrashed = false;
    this.taskService.update(task);
    this.load();
  }

  triggerPermanentDelete(task: Task): void {
    this.permanentTaskToDelete = task;
  }

  /**
   * Confirms permanent hard-deletion of the selected task, removing it forever from the database.
   */
  confirmPermanentDelete(): void {
    if (this.permanentTaskToDelete) {
      this.taskService.hardDelete(this.permanentTaskToDelete.id);
      this.permanentTaskToDelete = null;
      this.load();
    }
  }

  cancelPermanentDelete(): void {
    this.permanentTaskToDelete = null;
  }

  applyFilters(): void {
    if (this.searchTerm && this.searchTerm.length > 50) {
      this.searchTerm = this.searchTerm.substring(0, 50);
    }
    this.currentPage = 1;
    this.filterList();
  }

  /**
   * Filters the trashed tasks list by search query.
   */
  filterList(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredTrashedTasks = this.trashedTasks.filter(t => 
      !term || t.title.toLowerCase().includes(term) || (t.description && t.description.toLowerCase().includes(term))
    );
    this.updatePagination();
  }

  updatePagination(): void {
    const totalPages = this.totalPages;
    if (this.currentPage > totalPages) {
      this.currentPage = totalPages;
    }
    this.pagedTrashedTasks = this.filteredTrashedTasks.slice((this.currentPage - 1) * this.pageSize, this.currentPage * this.pageSize);
  }

  changePage(delta: number): void {
    this.currentPage += delta;
    this.updatePagination();
  }

  get totalPages(): number {
    return Math.ceil(this.filteredTrashedTasks.length / this.pageSize) || 1;
  }

  /**
   * Hard-deletes all currently trashed tasks.
   */
  emptyTrash(): void {
    this.taskService.emptyTrash();
    this.showEmptyTrashModal = false;
    this.load();
  }
}

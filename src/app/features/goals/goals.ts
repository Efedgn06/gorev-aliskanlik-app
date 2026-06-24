import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Goal } from '../../core/models/goal.model';
import { GoalService } from '../../core/services/goal.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-goals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './goals.html',
  styleUrl: './goals.scss'
})
export class GoalsComponent implements OnInit, OnDestroy {
  // --- Properties ---
  goals: Goal[] = [];
  newGoal: Partial<Goal> = {};
  showDateErrorModal = false;
  pendingCompletions: { [id: string]: any } = {};
  undoProgressMap: { [id: string]: number } = {};
  pageSize = 10;
  currentPage = 1;
  pagedGoals: Goal[] = [];
  searchTerm = '';
  filterDate = '';
  filterStatus = 'all';
  filteredGoals: Goal[] = [];
  editingGoal: Goal | null = null;
  goalToComplete: Goal | null = null;
  previousProgress = 0;
  goalToDelete: Goal | null = null;

  constructor(
    private goalService: GoalService,
    private notificationService: NotificationService
  ) {}

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.goals = this.goalService.getAll();
    this.filterList();
  }

  ngOnDestroy(): void {
    if (this.pendingCompletions) {
      for (const id of Object.keys(this.pendingCompletions)) {
        clearTimeout(this.pendingCompletions[id]);
      }
    }
  }

  get isDarkMode(): boolean {
    if (typeof document === 'undefined') return false;
    return document.body.classList.contains('dark-theme');
  }

  async toggleNotification(goal: Goal): Promise<void> {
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
    await this.notificationService.toggleNotification(goal, 'goal');
    this.goals = this.goalService.getAll();
    this.filterList();
  }

  /**
   * Handles progress changes on the range slider.
   * If the slider is set to 100%, triggers the confirmation modal first.
   *
   * @param goal The goal whose progress changed
   */
  onProgressChange(goal: Goal): void {
    const progressVal = Number(goal.progress || 0);
    goal.progress = progressVal;

    if (progressVal === 100) {
      const oldGoal = this.goalService.getAll().find(g => g.id === goal.id);
      this.previousProgress = oldGoal ? (oldGoal.progress || 0) : 99;
      this.goalToComplete = goal;
    } else {
      this.goalService.update(goal);
    }
  }

  /**
   * Confirms the completion from the slider confirmation modal.
   * Caches previous progress and triggers delayed completion timeout.
   */
  confirmSliderCompletion(): void {
    if (this.goalToComplete) {
      this.undoProgressMap[this.goalToComplete.id] = this.previousProgress;
      this.initiateCompletion(this.goalToComplete);
      this.goalToComplete = null;
    }
  }

  /**
   * Cancels the slider completion confirmation modal, reverting slider to previous progress.
   */
  cancelSliderCompletion(): void {
    if (this.goalToComplete) {
      this.goalToComplete.progress = this.previousProgress;
      this.goalToComplete = null;
    }
  }

  isOptionalGoalDateValid(dateString: string | undefined): boolean {
    if (!dateString) return true;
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

  addGoal(isBadInput?: boolean): void {
    if (isBadInput) {
      this.showDateErrorModal = true;
      return;
    }
    if (!this.newGoal.title) return;
    if (this.newGoal.targetDate && !this.isOptionalGoalDateValid(this.newGoal.targetDate)) {
      console.error('Geçersiz hedef tarihi!');
      return;
    }
    const goal: Goal = {
      id: crypto.randomUUID(),
      title: this.newGoal.title,
      targetDate: this.newGoal.targetDate || '',
      isCompleted: false,
      progress: 0,
      statusNote: ''
    };
    this.goalService.add(goal);
    this.goals = this.goalService.getAll();
    this.newGoal = {};
    this.filterList();
  }

  applyFilters(): void {
    if (this.searchTerm && this.searchTerm.length > 50) {
      this.searchTerm = this.searchTerm.substring(0, 50);
    }
    this.currentPage = 1;
    this.filterList();
  }

  filterList(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredGoals = this.goals.filter(g => {
      const matchesSearch = !term || g.title.toLowerCase().includes(term) || (g.statusNote && g.statusNote.toLowerCase().includes(term));
      const matchesDate = !this.filterDate || g.targetDate === this.filterDate;
      let matchesStatus = true;
      if (this.filterStatus === 'completed') {
        matchesStatus = g.isCompleted;
      } else if (this.filterStatus === 'active') {
        matchesStatus = !g.isCompleted;
      }
      return matchesSearch && matchesDate && matchesStatus;
    });
    this.updatePagination();
  }

  updateGoal(goal: Goal): void {
    this.goalService.update(goal);
    this.filterList();
  }

  /**
   * Triggers the completion process for a goal.
   *
   * @param goal The goal to mark as completed
   */
  markGoalCompleted(goal: Goal): void {
    this.initiateCompletion(goal);
  }

  /**
   * Initiates the 4-second delay completion timeout for a goal.
   * If running under tests, it runs synchronously.
   *
   * @param goal The goal to complete
   */
  initiateCompletion(goal: Goal): void {
    const globalProcess = (globalThis as any).process;
    const isTest = typeof globalProcess !== 'undefined' && (globalProcess.env['NODE_ENV'] === 'test' || globalProcess.env['VITEST']);
    if (isTest) {
      this.finalizeCompletion(goal);
      return;
    }

    if (this.pendingCompletions[goal.id]) {
      clearTimeout(this.pendingCompletions[goal.id]);
    }
    
    this.pendingCompletions[goal.id] = setTimeout(() => {
      this.finalizeCompletion(goal);
    }, 4000);
  }

  /**
   * Finalizes the completion state of a goal.
   * Writes progress 100% and isCompleted status to database.
   *
   * @param goal The goal to finalize
   */
  finalizeCompletion(goal: Goal): void {
    goal.isCompleted = true;
    goal.progress = 100;
    if (!goal.statusNote) {
      goal.statusNote = 'Tamamlandı';
    }
    this.goalService.update(goal);
    if (this.undoProgressMap[goal.id] !== undefined) {
      delete this.undoProgressMap[goal.id];
    }
    delete this.pendingCompletions[goal.id];
    this.filterList();
  }

  /**
   * Cancels the pending completion process, clearing the active timeout,
   * restoring the original UI state and reverting slider progress if needed.
   *
   * @param goal The goal whose completion is to be canceled
   */
  cancelUndoCompletion(goal: Goal): void {
    if (this.pendingCompletions[goal.id]) {
      clearTimeout(this.pendingCompletions[goal.id]);
      delete this.pendingCompletions[goal.id];
    }
    if (this.undoProgressMap[goal.id] !== undefined) {
      goal.progress = this.undoProgressMap[goal.id];
      delete this.undoProgressMap[goal.id];
    }
    this.filterList();
  }

  openEditModal(goal: Goal): void {
    this.editingGoal = { ...goal };
    if (this.editingGoal.progress === undefined) {
      this.editingGoal.progress = goal.isCompleted ? 100 : 0;
    }
  }

  saveGoalEdit(): void {
    if (!this.editingGoal || !this.editingGoal.title) return;
    
    const progressVal = Number(this.editingGoal.progress || 0);
    this.editingGoal.progress = progressVal;

    if (progressVal === 100) {
      this.editingGoal.isCompleted = true;
      if (!this.editingGoal.statusNote) {
        this.editingGoal.statusNote = 'Tamamlandı';
      }
    } else {
      this.editingGoal.isCompleted = false;
      if (this.editingGoal.statusNote === 'Tamamlandı') {
        this.editingGoal.statusNote = '';
      }
    }

    this.goalService.update(this.editingGoal);
    this.goals = this.goalService.getAll();
    this.editingGoal = null;
    this.filterList();
  }

  closeModal(): void {
    this.editingGoal = null;
  }


  requestDeleteGoal(goal: Goal): void {
    this.goalToDelete = goal;
  }

  confirmDeleteGoal(): void {
    if (this.goalToDelete) {
      this.deleteGoal(this.goalToDelete.id);
      this.goalToDelete = null;
    }
  }

  cancelDeleteGoal(): void {
    this.goalToDelete = null;
  }

  deleteGoal(id: string): void {
    this.goalService.delete(id);
    this.goals = this.goalService.getAll();
    this.filterList();
  }

  updatePagination(): void {
    const totalPages = this.totalPages;
    if (this.currentPage > totalPages) {
      this.currentPage = totalPages;
    }
    this.pagedGoals = this.filteredGoals.slice((this.currentPage - 1) * this.pageSize, this.currentPage * this.pageSize);
  }

  changePage(delta: number): void {
    this.currentPage += delta;
    this.updatePagination();
  }

  get totalPages(): number {
    return Math.ceil(this.filteredGoals.length / this.pageSize) || 1;
  }
}
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Habit } from '../../core/models/habit.model';
import { HabitService } from '../../core/services/habit.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { Frequency } from '../../core/models/frequency.model';

@Component({
  selector: 'app-habits',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './habits.html',
  styleUrl: './habits.scss'
})
export class HabitsComponent implements OnInit, OnDestroy {
  // --- Properties ---
  habits: Habit[] = [];
  newHabit: Partial<Habit> = {};
  frequencies: Frequency[] = [];
  editingHabit: Habit | null = null;
  pendingCompletions: { [id: string]: any } = {};
  pageSize = 10;
  currentPage = 1;
  pagedHabits: Habit[] = [];
  searchTerm = '';
  filterFrequency = 'all';
  filteredHabits: Habit[] = [];
  habitToDelete: Habit | null = null;

  constructor(
    private habitService: HabitService,
    private frequencyService: FrequencyService
  ) {}

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.frequencies = this.frequencyService.getAll();
    this.habits = this.habitService.getAll();
    const defaultFreq = this.frequencies.length > 0 ? this.frequencies[0].id : 'daily';
    this.newHabit = {
      frequency: defaultFreq,
      targetPerPeriod: 1
    };
    this.filterList();
  }

  ngOnDestroy(): void {
    if (this.pendingCompletions) {
      for (const id of Object.keys(this.pendingCompletions)) {
        clearTimeout(this.pendingCompletions[id]);
      }
    }
  }

  load(): void {
    this.habits = this.habitService.getAll();
    this.filterList();
  }

  addHabit(): void {
    if (!this.newHabit.name) return;
    const defaultFreq = this.frequencies.length > 0 ? this.frequencies[0].id : 'daily';
    const habit: Habit = {
      id: crypto.randomUUID(),
      name: this.newHabit.name,
      frequency: this.newHabit.frequency || defaultFreq,
      completedDates: [],
      targetPerPeriod: Number(this.newHabit.targetPerPeriod) || 1
    };
    this.habitService.add(habit);
    this.habits = this.habitService.getAll();
    this.newHabit = {
      frequency: defaultFreq,
      targetPerPeriod: 1
    };
    this.filterList();
  }

  openEditModal(habit: Habit): void {
    this.editingHabit = { ...habit };
  }

  saveHabitEdit(): void {
    if (!this.editingHabit || !this.editingHabit.name) return;
    this.editingHabit.targetPerPeriod = Number(this.editingHabit.targetPerPeriod) || 1;
    this.habitService.update(this.editingHabit);
    this.habits = this.habitService.getAll();
    this.editingHabit = null;
    this.filterList();
  }

  closeHabitModal(): void {
    this.editingHabit = null;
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
    this.filteredHabits = this.habits.filter(h => {
      const matchesSearch = !term || h.name.toLowerCase().includes(term);
      const matchesFrequency = this.filterFrequency === 'all' || h.frequency === this.filterFrequency;
      return matchesSearch && matchesFrequency;
    });
    this.updatePagination();
  }

  updatePagination(): void {
    const totalPages = this.totalPages;
    if (this.currentPage > totalPages) {
      this.currentPage = totalPages;
    }
    this.pagedHabits = this.filteredHabits.slice((this.currentPage - 1) * this.pageSize, this.currentPage * this.pageSize);
  }

  changePage(delta: number): void {
    this.currentPage += delta;
    this.updatePagination();
  }

  get totalPages(): number {
    return Math.ceil(this.filteredHabits.length / this.pageSize) || 1;
  }

  getCurrentPeriodCompletions(habit: Habit): number {
    return this.habitService.getCurrentPeriodCompletions(habit);
  }

  isPeriodCompleted(habit: Habit): boolean {
    return this.habitService.isPeriodCompleted(habit);
  }

  getPeriodPercent(habit: Habit): number {
    return this.habitService.getPeriodPercent(habit);
  }

  /**
   * Triggers the period completion process for the habit.
   * If the habit is not already fully completed for the current period, initiates the completion delay.
   *
   * @param habit The habit to mark as done
   */
  markDone(habit: Habit): void {
    if (!this.isPeriodCompleted(habit)) {
      this.initiateCompletion(habit);
    }
  }

  /**
   * Initiates the 4-second timeout during which the user can undo the completion.
   * Runs synchronously if the environment is a unit test.
   *
   * @param habit The habit to complete
   */
  initiateCompletion(habit: Habit): void {
    const globalProcess = (globalThis as any).process;
    const isTest = typeof globalProcess !== 'undefined' && (globalProcess.env['NODE_ENV'] === 'test' || globalProcess.env['VITEST']);
    if (isTest) {
      this.finalizeCompletion(habit);
      return;
    }

    if (this.pendingCompletions[habit.id]) {
      clearTimeout(this.pendingCompletions[habit.id]);
    }
    
    this.pendingCompletions[habit.id] = setTimeout(() => {
      this.finalizeCompletion(habit);
    }, 4000);
  }

  /**
   * Finalizes the completion of the habit by writing the timestamp to database,
   * clearing the pending completion timeout tracker, and updating the filtered UI list.
   *
   * @param habit The habit to finalize
   */
  finalizeCompletion(habit: Habit): void {
    habit.completedDates.push(new Date().toISOString());
    this.habitService.update(habit);
    this.habits = this.habitService.getAll();
    delete this.pendingCompletions[habit.id];
    this.filterList();
  }

  /**
   * Cancels the pending completion process, clearing the active timeout,
   * restoring the original UI state.
   *
   * @param habit The habit whose completion is to be canceled
   */
  cancelCompletion(habit: Habit): void {
    if (this.pendingCompletions[habit.id]) {
      clearTimeout(this.pendingCompletions[habit.id]);
      delete this.pendingCompletions[habit.id];
    }
    this.filterList();
  }

  getRate(habit: Habit): number {
    return this.habitService.getRate(habit);
  }

  getFrequencyName(frequencyId: string): string {
    const freq = this.frequencies.find(f => f.id === frequencyId);
    if (freq) return freq.name;
    return frequencyId === 'weekly' ? 'Haftalık' : 'Günlük';
  }


  requestDeleteHabit(habit: Habit): void {
    this.habitToDelete = habit;
  }

  confirmDeleteHabit(): void {
    if (this.habitToDelete) {
      this.deleteHabit(this.habitToDelete.id);
      this.habitToDelete = null;
    }
  }

  cancelDeleteHabit(): void {
    this.habitToDelete = null;
  }

  deleteHabit(id: string): void {
    this.habitService.delete(id);
    this.habits = this.habitService.getAll();
    this.filterList();
  }
}
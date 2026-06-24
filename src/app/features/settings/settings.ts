import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { TaskService } from '../../core/services/task.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { HabitService } from '../../core/services/habit.service';
import { NotificationService } from '../../core/services/notification.service';
import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';
import { Frequency } from '../../core/models/frequency.model';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.scss'
})
export class SettingsComponent implements OnInit {
  // --- Properties ---
  defaultPriority = 'Düşük';
  notificationTime = '09:00';
  saved = false;
  activeTab = 'general';
  editingItem: any | null = null;
  editingType: 'category' | 'priority' | 'frequency' | null = null;
  newItemName = '';
  newItemColor = '#3f51b5';
  newFrequencyInterval = 1;
  categories: Category[] = [];
  priorities: Priority[] = [];
  frequencies: Frequency[] = [];

  constructor(
    private categoryService: CategoryService,
    private priorityService: PriorityService,
    private taskService: TaskService,
    private frequencyService: FrequencyService,
    private habitService: HabitService,
    private notificationService: NotificationService
  ) {}

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    let dp = localStorage.getItem('defaultPriority') || 'Düşük';
    // Migrate legacy default priorities
    if (dp === 'low') dp = 'Düşük';
    else if (dp === 'medium') dp = 'Orta';
    else if (dp === 'high') dp = 'Yüksek';
    this.defaultPriority = dp;
    localStorage.setItem('defaultPriority', dp);

    this.notificationTime = localStorage.getItem('notificationTime') || '09:00';

    this.loadLists();
  }

  // --- Public Methods ---
  get isDarkMode(): boolean {
    return document.body.classList.contains('dark-theme');
  }

  toggleTheme(): void {
    if (this.isDarkMode) {
      localStorage.setItem('theme', 'light');
      document.body.classList.remove('dark-theme');
    } else {
      localStorage.setItem('theme', 'dark');
      document.body.classList.add('dark-theme');
    }
  }

  loadLists(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.frequencies = this.frequencyService.getAll();
  }

  save(): void {
    localStorage.setItem('defaultPriority', this.defaultPriority);
    localStorage.setItem('notificationTime', this.notificationTime);
    this.saved = true;
    setTimeout(() => this.saved = false, 2000);
  }

  saveNotificationTime(): void {
    localStorage.setItem('notificationTime', this.notificationTime);
  }

  changeTab(tabName: string): void {
    this.activeTab = tabName;
  }

  /**
   * Adds a new item of the specified type (category, priority, or frequency).
   * Generates a unique ID and persists the item using the respective service.
   *
   * @param type The type of the list to add the item to ('categories', 'priorities', or 'frequencies')
   */
  addItem(type: 'categories' | 'priorities' | 'frequencies'): void {
    if (!this.newItemName.trim()) return;

    if (type === 'categories') {
      const cat: Category = {
        id: crypto.randomUUID(),
        name: this.newItemName.trim(),
        color: this.newItemColor
      };
      this.categoryService.add(cat);
    } else if (type === 'priorities') {
      const pri: Priority = {
        id: crypto.randomUUID(),
        name: this.newItemName.trim(),
        color: this.newItemColor
      };
      this.priorityService.add(pri);
    } else if (type === 'frequencies') {
      const freq: Frequency = {
        id: crypto.randomUUID(),
        name: this.newItemName.trim(),
        daysInterval: this.newFrequencyInterval || 1
      };
      this.frequencyService.add(freq);
    }

    this.newItemName = '';
    this.newItemColor = '#3f51b5';
    this.newFrequencyInterval = 1;
    this.loadLists();
  }

  /**
   * Deletes an item. If the item (category or priority) is in use, it prompts the user
   * to reassign affected tasks to a fallback item before performing the deletion.
   *
   * @param item The item to delete
   * @param type The list type ('categories', 'priorities', or 'frequencies')
   */
  deleteItem(item: any, type: 'categories' | 'priorities' | 'frequencies'): void {
    if (type === 'categories') {
      const inUse = this.taskService.isCategoryInUse(item.name);
      if (inUse) {
        const confirmReassign = confirm(
          `"${item.name}" kategorisine sahip görevler bulunmaktadır. Sildiğiniz takdirde bu görevler varsayılan kategoriye aktarılacaktır. Devam etmek istiyor musunuz?`
        );
        if (!confirmReassign) return;
        
        // Reassign
        const remaining = this.categories.filter(c => c.id !== item.id);
        const fallback = remaining.length > 0 ? remaining[0].name : 'Kişisel';
        this.taskService.reassignCategory(item.name, fallback);
      }
      this.categoryService.delete(item.id);
    } else if (type === 'priorities') {
      const inUse = this.taskService.isPriorityInUse(item.name);
      if (inUse) {
        const confirmReassign = confirm(
          `"${item.name}" önceliğine sahip görevler bulunmaktadır. Sildiğiniz takdirde bu görevler varsayılan önceliğe aktarılacaktır. Devam etmek istiyor musunuz?`
        );
        if (!confirmReassign) return;

        // Reassign
        const remaining = this.priorities.filter(p => p.id !== item.id);
        const fallback = remaining.length > 0 ? remaining[0].name : 'Düşük';
        this.taskService.reassignPriority(item.name, fallback);

        // If default priority is this deleted priority, update it
        if (this.defaultPriority === item.name) {
          this.defaultPriority = fallback;
          localStorage.setItem('defaultPriority', fallback);
        }
      }
      this.priorityService.delete(item.id);
    } else if (type === 'frequencies') {
      const inUse = this.habitService.isFrequencyInUse(item.id);
      if (inUse) {
        alert("Bu sıklık bazı alışkanlıklar tarafından kullanılıyor, önce onları değiştirin.");
        return;
      }
      this.frequencyService.delete(item.id);
    }
    this.loadLists();
  }

  editItem(item: any, type: 'category' | 'priority' | 'frequency'): void {
    this.editingItem = { ...item };
    this.editingType = type;
  }

  /**
   * Saves updates to an edited item. Also handles syncing the renamed category
   * or priority name across all tasks that reference it.
   */
  saveEditItem(): void {
    if (!this.editingItem || !this.editingItem.name.trim()) return;

    const newName = this.editingItem.name.trim();

    if (this.editingType === 'category') {
      const oldItem = this.categories.find(c => c.id === this.editingItem.id);
      if (oldItem && oldItem.name !== newName) {
        // Sync name updates across all tasks
        this.taskService.updateCategoryName(oldItem.name, newName);
      }
      this.categoryService.update(this.editingItem);
    } else if (this.editingType === 'priority') {
      const oldItem = this.priorities.find(p => p.id === this.editingItem.id);
      if (oldItem && oldItem.name !== newName) {
        // Sync name updates across all tasks
        this.taskService.updatePriorityName(oldItem.name, newName);

        // Update defaultPriority if it matches the edited one
        if (this.defaultPriority === oldItem.name) {
          this.defaultPriority = newName;
          localStorage.setItem('defaultPriority', newName);
        }
      }
      this.priorityService.update(this.editingItem);
    } else if (this.editingType === 'frequency') {
      this.frequencyService.update(this.editingItem);
    }

    this.editingItem = null;
    this.editingType = null;
    this.loadLists();
  }

  cancelEditItem(): void {
    this.editingItem = null;
    this.editingType = null;
  }

  get permissionState(): string {
    return this.notificationService.permissionState;
  }

  getPermissionText(): string {
    switch (this.permissionState) {
      case 'granted':
        return 'Verildi';
      case 'denied':
        return 'Reddedildi';
      case 'default':
      default:
        return 'Bekleniyor';
    }
  }

  async requestPermission(): Promise<void> {
    const res = await this.notificationService.requestAndEnableNotifications();
    if (res === 'denied') {
      alert('Tarayıcınızdan bildirimleri engellediniz. Lütfen adres çubuğundaki kilit (veya ayarlar) ikonuna tıklayarak bu site için bildirimlere izin verin ve sayfayı yenileyin.');
    }
  }

  get globalNotificationsDisabled(): boolean {
    return this.notificationService.globalDisabled;
  }

  toggleGlobalSilence(): void {
    this.notificationService.globalDisabled = !this.notificationService.globalDisabled;
  }
}
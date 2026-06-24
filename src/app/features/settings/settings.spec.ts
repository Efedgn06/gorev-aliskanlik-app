import { TestBed, ComponentFixture } from '@angular/core/testing';
import { SettingsComponent } from './settings';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { TaskService } from '../../core/services/task.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { HabitService } from '../../core/services/habit.service';

describe('SettingsComponent', () => {
  let component: SettingsComponent;
  let fixture: ComponentFixture<SettingsComponent>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [
        CategoryService,
        PriorityService,
        TaskService,
        FrequencyService,
        HabitService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create SettingsComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should load default priority and notification time on init', () => {
    localStorage.setItem('defaultPriority', 'Yüksek');
    localStorage.setItem('notificationTime', '10:30');
    
    component.ngOnInit();
    
    expect(component.defaultPriority).toBe('Yüksek');
    expect(component.notificationTime).toBe('10:30');
  });

  it('should save default priority and notification time to localStorage on save', () => {
    component.defaultPriority = 'Orta';
    component.notificationTime = '18:15';
    
    component.save();
    
    expect(localStorage.getItem('defaultPriority')).toBe('Orta');
    expect(localStorage.getItem('notificationTime')).toBe('18:15');
    expect(component.saved).toBe(true);
  });

  it('should toggle theme and update localStorage and document.body class', () => {
    document.body.classList.remove('dark-theme');
    localStorage.setItem('theme', 'light');

    expect(component.isDarkMode).toBe(false);

    component.toggleTheme();
    expect(component.isDarkMode).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.body.classList.contains('dark-theme')).toBe(true);

    component.toggleTheme();
    expect(component.isDarkMode).toBe(false);
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.body.classList.contains('dark-theme')).toBe(false);
  });
});

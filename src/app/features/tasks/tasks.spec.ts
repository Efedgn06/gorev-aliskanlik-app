import { TestBed, ComponentFixture } from '@angular/core/testing';
import { TasksComponent } from './tasks';
import { TaskService } from '../../core/services/task.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { Task } from '../../core/models/task.model';

describe('TasksComponent', () => {
  let component: TasksComponent;
  let fixture: ComponentFixture<TasksComponent>;
  let taskService: TaskService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TasksComponent],
      providers: [TaskService, CategoryService, PriorityService]
    }).compileComponents();

    fixture = TestBed.createComponent(TasksComponent);
    component = fixture.componentInstance;
    taskService = TestBed.inject(TaskService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create TasksComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should read defaultPriority from localStorage on init', () => {
    localStorage.setItem('defaultPriority', 'Yüksek');
    component.resetNewTaskForm();
    expect(component.newTask.priority).toBe('Yüksek');
  });

  it('should add a task and reload', () => {
    component.newTask = {
      title: 'New Task Title',
      description: 'New Task Desc',
      dueDate: '2026-06-25',
      category: 'İş',
      priority: 'Orta'
    };
    component.addTask();

    const tasks = taskService.getAll();
    expect(tasks.length).toBe(1);
    expect(tasks[0].title).toBe('New Task Title');
    expect(component.tasks.length).toBe(1);
  });

  it('should trigger date error modal and not add task if badInput is true', () => {
    component.newTask = {
      title: 'Bad Date Task',
      description: 'Desc',
      dueDate: '',
      category: 'İş',
      priority: 'Orta'
    };
    component.addTask(true);

    expect(component.showDateErrorModal).toBe(true);
    expect(taskService.getAll().length).toBe(0);
  });

  it('should truncate title to 35 chars and description to 200 chars when adding a task', () => {
    const longTitle = 'a'.repeat(50);
    const longDesc = 'b'.repeat(250);
    component.newTask = {
      title: longTitle,
      description: longDesc,
      dueDate: '2026-06-25',
      category: 'İş',
      priority: 'Orta'
    };
    component.addTask();

    const tasks = taskService.getAll();
    expect(tasks.length).toBe(1);
    expect(tasks[0].title.length).toBe(35);
    expect(tasks[0].title).toBe('a'.repeat(35));
    expect(tasks[0].description.length).toBe(200);
    expect(tasks[0].description).toBe('b'.repeat(200));
  });

  it('should validate date correctly', () => {
    expect(component.isValidDate('2026-06-25')).toBe(true);
    expect(component.isValidDate('2099-12-31')).toBe(true);
    expect(component.isValidDate('2000-01-01')).toBe(true);
    expect(component.isValidDate('20245-06-25')).toBe(false);
    expect(component.isValidDate('2026-02-30')).toBe(false);
    expect(component.isValidDate('')).toBe(false);
    expect(component.isValidDate(undefined)).toBe(false);
  });

  it('should not add task if dueDate is invalid', () => {
    component.newTask = {
      title: 'Invalid Date Task',
      dueDate: '20245-06-25'
    };
    component.addTask();

    expect(taskService.getAll().length).toBe(0);
  });

  it('should not update task if dueDate is invalid', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Original Title',
      description: 'Desc',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.dueDate = '20245-06-25';
    component.updateTask();

    expect(component.editingTask).not.toBeNull();
    const tasks = taskService.getAll();
    expect(tasks[0].dueDate).toBe('2026-06-25');
  });

  it('should enter edit mode when selectTaskForEdit is called', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Task to Edit',
      description: 'Description',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    component.selectTaskForEdit(task);

    expect(component.editingTask).toEqual(task);
  });

  it('should cancel edit mode when cancelEdit is called', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Task to Edit',
      description: 'Description',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    component.selectTaskForEdit(task);
    component.cancelEdit();

    expect(component.editingTask).toBeNull();
  });

  it('should trigger date error modal and not update task if badInput is true during edit', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Original Title',
      description: 'Desc',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = 'Changed Title';
    component.updateTask(true);

    expect(component.showDateErrorModal).toBe(true);
    expect(component.editingTask).not.toBeNull();
    const tasks = taskService.getAll();
    expect(tasks[0].title).toBe('Original Title');
  });

  it('should set completedAt timestamp when toggling task status to done, and clear it when toggling back', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Active Task',
      description: 'Description',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    taskService.add(task);
    component.load();

    // Toggle to done
    component.toggleStatus(component.tasks[0]);
    let tasks = taskService.getAll();
    expect(tasks[0].status).toBe('done');
    expect(tasks[0].completedAt).toBeDefined();

    // Toggle back to active
    component.toggleStatus(tasks[0]);
    tasks = taskService.getAll();
    expect(tasks[0].status).toBe('todo');
    expect(tasks[0].completedAt).toBeUndefined();
  });

  it('should update task in edit mode', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Original Title',
      description: 'Desc',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = 'Updated Title';
    component.updateTask();

    expect(component.editingTask).toBeNull();
    const tasks = taskService.getAll();
    expect(tasks[0].title).toBe('Updated Title');
  });

  it('should truncate title to 35 chars and description to 200 chars when updating a task', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Original Title',
      description: 'Desc',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = 'a'.repeat(50);
    component.editingTask!.description = 'b'.repeat(250);
    component.updateTask();

    const tasks = taskService.getAll();
    expect(tasks[0].title.length).toBe(35);
    expect(tasks[0].title).toBe('a'.repeat(35));
    expect(tasks[0].description!.length).toBe(200);
    expect(tasks[0].description).toBe('b'.repeat(200));
  });

  it('should identify upcoming tasks correctly', () => {
    const today = new Date().toISOString().split('T')[0];
    const taskUpcoming: Task = {
      id: 'task-up',
      title: 'Upcoming Task',
      description: '',
      status: 'todo',
      priority: 'Düşük',
      dueDate: today,
      category: 'Kişisel'
    };
    const taskFar: Task = {
      id: 'task-far',
      title: 'Far Task',
      description: '',
      status: 'todo',
      priority: 'Düşük',
      dueDate: '2026-12-31',
      category: 'İş'
    };

    taskService.add(taskUpcoming);
    taskService.add(taskFar);
    component.load();

    expect(component.upcomingTasks.length).toBe(1);
    expect(component.upcomingTasks[0].id).toBe('task-up');
  });

  it('should filter and sort tasks correctly', () => {
    const task1: Task = {
      id: '1',
      title: 'A Task',
      description: '',
      status: 'todo',
      priority: 'Düşük',
      dueDate: '2026-06-20',
      category: 'İş'
    };
    const task2: Task = {
      id: '2',
      title: 'B Task',
      description: '',
      status: 'todo',
      priority: 'Yüksek',
      dueDate: '2026-06-18',
      category: 'Okul'
    };
    taskService.add(task1);
    taskService.add(task2);
    component.load();

    // Filter by Category
    component.filterCategory = 'İş';
    component.applyFilter();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].id).toBe('1');

    // Reset filter category and sort by Priority
    component.filterCategory = 'all';
    component.sortBy = 'priority';
    component.applyFilter();
    expect(component.filtered[0].id).toBe('2'); // High priority first

    // Sort by DueDate
    component.sortBy = 'dueDate';
    component.applyFilter();
    expect(component.filtered[0].id).toBe('2'); // '2026-06-18' comes before '2026-06-20'
  });

  it('should trigger deletion modal and move task to trash on confirm', () => {
    const task: Task = {
      id: 'task-del',
      title: 'Task to Delete',
      description: 'Desc',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    taskService.add(task);
    component.load();

    component.triggerDelete(task);
    expect(component.taskToDelete).toEqual(task);

    component.confirmMoveToTrash();
    expect(component.taskToDelete).toBeNull();
    
    expect(taskService.getAll().length).toBe(0);
    expect(taskService.getTrashedTasks().length).toBe(1);
    expect(taskService.getTrashedTasks()[0].title).toBe('Task to Delete');
  });

  it('should cancel delete modal and keep task active', () => {
    const task: Task = {
      id: 'task-del',
      title: 'Task to Delete',
      description: 'Desc',
      status: 'todo',
      priority: 'Orta',
      dueDate: '2026-06-25',
      category: 'İş'
    };
    taskService.add(task);
    component.load();

    component.triggerDelete(task);
    component.cancelMoveToTrash();

    expect(component.taskToDelete).toBeNull();
    expect(taskService.getAll().length).toBe(1);
  });

  it('should filter tasks by search term, priority, category, and date', () => {
    const task1: Task = { id: 't1', title: 'Buy milk', description: 'At market', status: 'todo', priority: 'Orta', dueDate: '2026-07-01', category: 'Kişisel' };
    const task2: Task = { id: 't2', title: 'Work report', description: 'Write monthly report', status: 'todo', priority: 'Yüksek', dueDate: '2026-07-02', category: 'İş' };
    taskService.add(task1);
    taskService.add(task2);
    component.load();

    expect(component.filtered.length).toBe(2);

    // Filter by search term
    component.searchTerm = 'milk';
    component.applyFilters();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].title).toBe('Buy milk');

    // Filter by category
    component.searchTerm = '';
    component.filterCategory = 'İş';
    component.applyFilters();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].title).toBe('Work report');

    // Filter by date
    component.filterCategory = 'all';
    component.filterDate = '2026-07-01';
    component.applyFilters();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].title).toBe('Buy milk');
  });
});

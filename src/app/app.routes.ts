import { Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard';
import { TasksComponent } from './features/tasks/tasks';
import { HabitsComponent } from './features/habits/habits';
import { GoalsComponent } from './features/goals/goals';
import { SettingsComponent } from './features/settings/settings';
import { TrashComponent } from './features/trash/trash';
import { CompletedTasksComponent } from './features/completed/completed';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent, data: { animation: 'DashboardPage' } },
  { path: 'tasks',     component: TasksComponent,     data: { animation: 'TasksPage' } },
  { path: 'completed', component: CompletedTasksComponent, data: { animation: 'CompletedPage' } },
  { path: 'habits',    component: HabitsComponent,    data: { animation: 'HabitsPage' } },
  { path: 'goals',     component: GoalsComponent,     data: { animation: 'GoalsPage' } },
  { path: 'settings',  component: SettingsComponent,  data: { animation: 'SettingsPage' } },
  { path: 'trash',     component: TrashComponent,     data: { animation: 'TrashPage' } },
];
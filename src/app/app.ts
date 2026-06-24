import { Component, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { trigger, transition, style, query, animate, group } from '@angular/animations';
import { NotificationService } from './core/services/notification.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  animations: [
    trigger('routeAnimations', [
      transition('void => *', []),
      transition('* <=> *', [
        query(':enter, :leave', style({ position: 'absolute', top: 0, left: 0, width: '100%' }), { optional: true }),
        query(':enter', style({ opacity: 0, transform: 'translateX(30px)' }), { optional: true }),
        group([
          query(':leave', animate('0.25s cubic-bezier(0.35, 0, 0.25, 1)', style({ opacity: 0, transform: 'translateX(-30px)' })), { optional: true }),
          query(':enter', animate('0.25s cubic-bezier(0.35, 0, 0.25, 1)', style({ opacity: 1, transform: 'translateX(0)' })), { optional: true })
        ])
      ])
    ])
  ]
})
export class App implements OnInit {
  title = 'gorev-aliskanlik-app';

  constructor(private notificationService: NotificationService) {}

  get isDarkMode(): boolean {
    return document.body.classList.contains('dark-theme');
  }

  prepareRoute(outlet: RouterOutlet) {
    return outlet && outlet.activatedRouteData && outlet.activatedRouteData['animation'];
  }

  ngOnInit(): void {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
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
}
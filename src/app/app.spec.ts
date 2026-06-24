import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideNoopAnimations()
      ]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render brand', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const brandText = compiled.querySelector('.brand')?.textContent || '';
    expect(brandText).toContain('checklist');
    expect(brandText).toContain('Görev Takip');
  });

  it('should load theme preference from localStorage on init', () => {
    localStorage.setItem('theme', 'dark');
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.ngOnInit();
    expect(app.isDarkMode).toBe(true);
    expect(document.body.classList.contains('dark-theme')).toBe(true);
  });

  it('should toggle theme on toggleTheme call', () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.ngOnInit();
    expect(app.isDarkMode).toBe(false);

    app.toggleTheme();
    expect(app.isDarkMode).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.body.classList.contains('dark-theme')).toBe(true);

    app.toggleTheme();
    expect(app.isDarkMode).toBe(false);
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.body.classList.contains('dark-theme')).toBe(false);
  });
});

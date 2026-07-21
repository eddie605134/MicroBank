import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { clearSession, setSession } from '@microbank/shared/auth';
import { App } from './app';

const staffSession = {
  accessToken: 'a',
  refreshToken: 'r',
  user: { id: 'u-staff', username: 'staff', displayName: '王行員', role: 'staff' as const },
};

describe('App', () => {
  beforeEach(async () => {
    clearSession();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows only the brand while logged out', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.brand')?.textContent).toContain('MicroBank');
    expect(el.querySelectorAll('nav a').length).toBe(0);
  });

  it('shows nav (incl. admin for staff) after login', async () => {
    const fixture = TestBed.createComponent(App);
    setSession(staffSession);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('nav a').length).toBe(3);
    expect(el.querySelector('.user-name')?.textContent).toContain('王行員');
  });

  it('hides the admin link for customers', async () => {
    const fixture = TestBed.createComponent(App);
    setSession({
      ...staffSession,
      user: { id: 'u-amy', username: 'amy', displayName: '陳小美', role: 'customer', customerId: 'c-001' },
    });
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('nav a').length).toBe(2);
  });
});

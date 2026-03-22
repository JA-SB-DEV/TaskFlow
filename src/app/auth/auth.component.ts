import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LoginComponent } from './login.component';
import { RegisterComponent } from './register.component';

type AuthView = 'login' | 'register';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [LoginComponent, RegisterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <!-- Background decorative elements -->
      <div class="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-100 blur-3xl opacity-50 mix-blend-multiply pointer-events-none"></div>
      <div class="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-blue-100 blur-3xl opacity-50 mix-blend-multiply pointer-events-none"></div>
      
      <div class="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl relative z-10 border border-gray-100">
        @if (currentView() === 'login') {
          <app-login (goToRegister)="setView('register')" />
        } @else {
          <app-register (goToLogin)="setView('login')" />
        }
      </div>
    </div>
  `
})
export class AuthComponent {
  currentView = signal<AuthView>('login');

  setView(view: AuthView) {
    this.currentView.set(view);
  }
}

import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { GoogleButtonComponent } from './components/google-button.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule, GoogleButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full animate-fade-in">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-gray-900 tracking-tight">Bienvenido de nuevo</h1>
        <p class="text-gray-500 mt-2 text-sm">Ingresa a tu cuenta para continuar</p>
      </div>

      <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-5">
        <div>
          <label for="email" class="block text-sm font-medium text-gray-700 mb-1">Correo electrónico</label>
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <mat-icon class="text-gray-400 text-xl">email</mat-icon>
            </div>
            <input
              id="email"
              type="email"
              formControlName="email"
              placeholder="tu@correo.com"
              class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
              [class.border-red-300]="loginForm.get('email')?.invalid && loginForm.get('email')?.touched"
            />
          </div>
          @if (loginForm.get('email')?.invalid && loginForm.get('email')?.touched) {
            <p class="mt-1 text-xs text-red-500">Ingresa un correo válido.</p>
          }
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label for="password" class="block text-sm font-medium text-gray-700">Contraseña</label>
            <button type="button" class="text-xs font-medium text-indigo-600 hover:text-indigo-500">
              ¿Olvidaste tu contraseña?
            </button>
          </div>
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <mat-icon class="text-gray-400 text-xl">lock</mat-icon>
            </div>
            <input
              id="password"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="password"
              placeholder="••••••••"
              class="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
              [class.border-red-300]="loginForm.get('password')?.invalid && loginForm.get('password')?.touched"
            />
            <button
              type="button"
              (click)="togglePassword()"
              class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <mat-icon class="text-xl">{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </div>
          @if (loginForm.get('password')?.invalid && loginForm.get('password')?.touched) {
            <p class="mt-1 text-xs text-red-500">La contraseña es obligatoria.</p>
          }
        </div>

        <button
          type="submit"
          [disabled]="loginForm.invalid || isLoading()"
          class="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          @if (isLoading()) {
            <mat-icon class="animate-spin mr-2">refresh</mat-icon>
            Iniciando sesión...
          } @else {
            Iniciar sesión
          }
        </button>
        
        @if (errorMessage()) {
          <div class="mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm border border-red-200">
            {{ errorMessage() }}
          </div>
        }
      </form>

      <div class="mt-6">
        <div class="relative">
          <div class="absolute inset-0 flex items-center">
            <div class="w-full border-t border-gray-200"></div>
          </div>
          <div class="relative flex justify-center text-sm">
            <span class="px-2 bg-white text-gray-500">O continúa con</span>
          </div>
        </div>

        <div class="mt-6">
          <app-google-button (clicked)="onGoogleLogin()" />
        </div>
      </div>

      <p class="mt-8 text-center text-sm text-gray-600">
        ¿No tienes una cuenta?
        <button type="button" (click)="goToRegister.emit()" class="font-medium text-indigo-600 hover:text-indigo-500">
          Regístrate
        </button>
      </p>
    </div>
  `
})
export class LoginComponent {
  goToRegister = output<void>();
  showPassword = signal(false);
  
  private authService = inject(AuthService);
  private router = inject(Router);

  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required])
  });

  errorMessage = signal<string | null>(null);
  isLoading = signal<boolean>(false);

  togglePassword() {
    this.showPassword.update(v => !v);
  }

  async onSubmit() {
    if (this.loginForm.valid) {
      this.errorMessage.set(null);
      this.isLoading.set(true);
      const { email, password } = this.loginForm.value;
      
      try {
        await this.authService.loginWithEmail(email!, password!);
      } catch (error) {
        if ((error as { code?: string }).code === 'auth/invalid-credential') {
          this.errorMessage.set('Correo o contraseña incorrectos.');
        } else {
          this.errorMessage.set('Ocurrió un error al iniciar sesión.');
        }
      } finally {
        this.isLoading.set(false);
      }
    } else {
      this.loginForm.markAllAsTouched();
    }
  }

  onGoogleLogin() {
    this.authService.loginWithGoogle();
  }
}

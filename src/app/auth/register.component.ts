import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { GoogleButtonComponent } from './components/google-button.component';

// Custom validator for password match
function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  
  if (password !== confirmPassword && confirmPassword) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule, GoogleButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full animate-fade-in">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-gray-900 tracking-tight">Crea tu cuenta</h1>
        <p class="text-gray-500 mt-2 text-sm">Únete a nosotros hoy mismo</p>
      </div>

      <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="space-y-4">
        <div>
          <label for="name" class="block text-sm font-medium text-gray-700 mb-1">Nombre completo</label>
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <mat-icon class="text-gray-400 text-xl">person</mat-icon>
            </div>
            <input
              id="name"
              type="text"
              formControlName="name"
              placeholder="Juan Pérez"
              class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
              [class.border-red-300]="registerForm.get('name')?.invalid && registerForm.get('name')?.touched"
            />
          </div>
          @if (registerForm.get('name')?.invalid && registerForm.get('name')?.touched) {
            <p class="mt-1 text-xs text-red-500">El nombre es obligatorio.</p>
          }
        </div>

        <div>
          <label for="reg-email" class="block text-sm font-medium text-gray-700 mb-1">Correo electrónico</label>
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <mat-icon class="text-gray-400 text-xl">email</mat-icon>
            </div>
            <input
              id="reg-email"
              type="email"
              formControlName="email"
              placeholder="tu@correo.com"
              class="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
              [class.border-red-300]="registerForm.get('email')?.invalid && registerForm.get('email')?.touched"
            />
          </div>
          @if (registerForm.get('email')?.invalid && registerForm.get('email')?.touched) {
            <p class="mt-1 text-xs text-red-500">Ingresa un correo válido.</p>
          }
        </div>

        <div>
          <label for="reg-password" class="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <mat-icon class="text-gray-400 text-xl">lock</mat-icon>
            </div>
            <input
              id="reg-password"
              [type]="showPassword() ? 'text' : 'password'"
              formControlName="password"
              (input)="updatePasswordStrength()"
              placeholder="••••••••"
              class="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
              [class.border-red-300]="registerForm.get('password')?.invalid && registerForm.get('password')?.touched"
            />
            <button
              type="button"
              (click)="togglePassword()"
              class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <mat-icon class="text-xl">{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </div>
          
          <!-- Password Strength Indicator -->
          @if (registerForm.get('password')?.value) {
            <div class="mt-2">
              <div class="flex justify-between items-center mb-1">
                <span class="text-xs font-medium text-gray-500">Seguridad de la contraseña:</span>
                <span class="text-xs font-semibold" [class]="strengthColorClass()">{{ strengthText() }}</span>
              </div>
              <div class="flex gap-1 h-1.5 w-full">
                <div class="flex-1 rounded-full transition-colors duration-300" [class]="strength() >= 1 ? strengthColorClass(true) : 'bg-gray-200'"></div>
                <div class="flex-1 rounded-full transition-colors duration-300" [class]="strength() >= 2 ? strengthColorClass(true) : 'bg-gray-200'"></div>
                <div class="flex-1 rounded-full transition-colors duration-300" [class]="strength() >= 3 ? strengthColorClass(true) : 'bg-gray-200'"></div>
                <div class="flex-1 rounded-full transition-colors duration-300" [class]="strength() >= 4 ? strengthColorClass(true) : 'bg-gray-200'"></div>
              </div>
            </div>
          }

          @if (registerForm.get('password')?.invalid && registerForm.get('password')?.touched) {
            <p class="mt-1 text-xs text-red-500">La contraseña debe tener al menos 6 caracteres.</p>
          }
        </div>

        <div>
          <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-1">Confirmar contraseña</label>
          <div class="relative">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <mat-icon class="text-gray-400 text-xl">lock_outline</mat-icon>
            </div>
            <input
              id="confirmPassword"
              [type]="showConfirmPassword() ? 'text' : 'password'"
              formControlName="confirmPassword"
              placeholder="••••••••"
              class="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
              [class.border-red-300]="registerForm.errors?.['passwordMismatch'] && registerForm.get('confirmPassword')?.touched"
            />
            <button
              type="button"
              (click)="toggleConfirmPassword()"
              class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              <mat-icon class="text-xl">{{ showConfirmPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </div>
          @if (registerForm.errors?.['passwordMismatch'] && registerForm.get('confirmPassword')?.touched) {
            <p class="mt-1 text-xs text-red-500">Las contraseñas no coinciden.</p>
          }
        </div>

        <button
          type="submit"
          [disabled]="registerForm.invalid || isLoading()"
          class="w-full mt-2 flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          @if (isLoading()) {
            <mat-icon class="animate-spin mr-2">refresh</mat-icon>
            Creando cuenta...
          } @else {
            Crear cuenta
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
            <span class="px-2 bg-white text-gray-500">O regístrate con</span>
          </div>
        </div>

        <div class="mt-6">
          <app-google-button (clicked)="onGoogleRegister()" />
        </div>
      </div>

      <p class="mt-8 text-center text-sm text-gray-600">
        ¿Ya tienes una cuenta?
        <button type="button" (click)="goToLogin.emit()" class="font-medium text-indigo-600 hover:text-indigo-500">
          Inicia sesión
        </button>
      </p>
    </div>
  `
})
export class RegisterComponent {
  goToLogin = output<void>();
  
  showPassword = signal(false);
  showConfirmPassword = signal(false);
  strength = signal(0);

  private authService = inject(AuthService);
  private router = inject(Router);

  registerForm = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.minLength(2)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(6)]),
    confirmPassword: new FormControl('', [Validators.required])
  }, { validators: passwordMatchValidator });

  strengthText = computed(() => {
    switch (this.strength()) {
      case 1: return 'Débil';
      case 2: return 'Regular';
      case 3: return 'Buena';
      case 4: return 'Fuerte';
      default: return '';
    }
  });

  strengthColorClass(isBg = false) {
    const s = this.strength();
    if (isBg) {
      if (s === 1) return 'bg-red-500';
      if (s === 2) return 'bg-yellow-500';
      if (s === 3) return 'bg-blue-500';
      if (s === 4) return 'bg-green-500';
      return 'bg-gray-200';
    } else {
      if (s === 1) return 'text-red-500';
      if (s === 2) return 'text-yellow-600';
      if (s === 3) return 'text-blue-600';
      if (s === 4) return 'text-green-600';
      return 'text-gray-500';
    }
  }

  togglePassword() {
    this.showPassword.update(v => !v);
  }

  toggleConfirmPassword() {
    this.showConfirmPassword.update(v => !v);
  }

  updatePasswordStrength() {
    const password = this.registerForm.get('password')?.value || '';
    let score = 0;
    
    if (!password) {
      this.strength.set(0);
      return;
    }
    
    // Length check
    if (password.length > 5) score += 1;
    
    // Contains lowercase and uppercase
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    
    // Contains numbers
    if (/\d/.test(password)) score += 1;
    
    // Contains special characters
    if (/[^a-zA-Z0-9]/.test(password)) score += 1;
    
    this.strength.set(score);
  }

  errorMessage = signal<string | null>(null);
  isLoading = signal<boolean>(false);

  async onSubmit() {
    if (this.registerForm.valid) {
      this.errorMessage.set(null);
      this.isLoading.set(true);
      const { email, password, name } = this.registerForm.value;
      
      try {
        await this.authService.registerWithEmail(email!, password!, name!);
      } catch (error) {
        const firebaseError = error as { code?: string };
        if (firebaseError.code === 'auth/email-already-in-use') {
          this.errorMessage.set('El correo ya está en uso.');
        } else if (firebaseError.code === 'auth/weak-password') {
          this.errorMessage.set('La contraseña es muy débil.');
        } else {
          this.errorMessage.set('Ocurrió un error al registrarse.');
        }
      } finally {
        this.isLoading.set(false);
      }
    } else {
      this.registerForm.markAllAsTouched();
    }
  }

  onGoogleRegister() {
    this.authService.loginWithGoogle();
    this.router.navigate(['/dashboard']);
  }
}

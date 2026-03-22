import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-profile-modal',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Backdrop -->
    <div 
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
      (click)="closeModal.emit()"
      (keydown.escape)="closeModal.emit()"
    >
      <!-- Modal Content -->
      <div 
        role="document"
        tabindex="0"
        class="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden outline-none transition-colors duration-200"
        (click)="$event.stopPropagation()"
        (keydown.escape)="closeModal.emit()"
      >
        <!-- Header -->
        <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white">Mi Perfil</h2>
          <button 
            (click)="closeModal.emit()"
            class="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-6 space-y-6">
          <!-- Avatar Section -->
          <div class="flex flex-col items-center gap-3">
            <div class="relative group cursor-pointer">
              <img [src]="authService.currentUser()?.avatarUrl" alt="Avatar" class="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700 border-4 border-white dark:border-gray-800 shadow-sm object-cover" />
              <button class="absolute bottom-0 right-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-md hover:bg-indigo-700 transition-colors border-2 border-white dark:border-gray-800">
                <mat-icon class="text-[16px] w-[16px] h-[16px]">edit</mat-icon>
              </button>
            </div>
            <p class="text-xs text-gray-500 dark:text-gray-400 font-medium">Haz clic para cambiar tu foto</p>
          </div>

          <!-- Form Fields -->
          <div class="space-y-4">
            <div>
              <label for="nameInput" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre Completo</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <mat-icon class="text-gray-400 dark:text-gray-500 text-[18px] w-[18px] h-[18px]">person</mat-icon>
                </div>
                <input 
                  id="nameInput"
                  #nameInput
                  type="text" 
                  [value]="authService.currentUser()?.name"
                  class="block w-full pl-10 pr-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
                  placeholder="Tu nombre"
                >
              </div>
            </div>

            <div>
              <label for="emailInput" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Correo Electrónico</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <mat-icon class="text-gray-400 dark:text-gray-500 text-[18px] w-[18px] h-[18px]">email</mat-icon>
                </div>
                <input 
                  id="emailInput"
                  type="email" 
                  [value]="authService.currentUser()?.email"
                  disabled
                  class="block w-full pl-10 pr-3 py-2 border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 rounded-lg sm:text-sm cursor-not-allowed transition-colors"
                >
              </div>
              <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">El correo electrónico no se puede cambiar.</p>
            </div>
            
            <div>
              <label for="roleInput" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rol</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <mat-icon class="text-gray-400 dark:text-gray-500 text-[18px] w-[18px] h-[18px]">badge</mat-icon>
                </div>
                <input 
                  id="roleInput"
                  type="text" 
                  value="Administrador"
                  disabled
                  class="block w-full pl-10 pr-3 py-2 border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 rounded-lg sm:text-sm cursor-not-allowed transition-colors"
                >
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="px-6 py-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-3 transition-colors">
          <button 
            (click)="closeModal.emit()"
            class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancelar
          </button>
          <button 
            (click)="saveChanges(nameInput.value)"
            class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Guardar Cambios
          </button>
        </div>
      </div>
    </div>
  `
})
export class ProfileModalComponent {
  authService = inject(AuthService);
  closeModal = output<void>();

  saveChanges(name: string) {
    if (name.trim()) {
      this.authService.updateProfile({ 
        name: name.trim(),
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name.trim()}`
      });
    }
    this.closeModal.emit();
  }
}

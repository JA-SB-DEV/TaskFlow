import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { ProjectService } from '../../core/services/project.service';

@Component({
  selector: 'app-new-project-modal',
  standalone: true,
  imports: [MatIconModule, FormsModule],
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
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white">Nuevo Proyecto</h2>
          <button 
            (click)="closeModal.emit()"
            class="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-6 space-y-4">
          <div>
            <label for="projectName" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre del proyecto *</label>
            <input 
              id="projectName"
              type="text" 
              [ngModel]="projectName()"
              (ngModelChange)="projectName.set($event)"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
              placeholder="Ej. Rediseño del sitio web"
            >
          </div>

          <div>
            <label for="projectDescription" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción</label>
            <textarea 
              id="projectDescription"
              [ngModel]="projectDescription()"
              (ngModelChange)="projectDescription.set($event)"
              rows="3"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors resize-none"
              placeholder="Opcional"
            ></textarea>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="startDate" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha de inicio *</label>
              <input 
                id="startDate"
                type="date" 
                [ngModel]="startDate()"
                (ngModelChange)="startDate.set($event)"
                class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
              >
            </div>
            <div>
              <label for="estimatedEndDate" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha estimada fin *</label>
              <input 
                id="estimatedEndDate"
                type="date" 
                [ngModel]="estimatedEndDate()"
                (ngModelChange)="estimatedEndDate.set($event)"
                class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
              >
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-3">
          <button 
            type="button"
            (click)="closeModal.emit()"
            class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-800 transition-colors"
          >
            Cancelar
          </button>
          <button 
            type="button"
            (click)="createProject()"
            [disabled]="!isValid() || isSubmitting()"
            class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            @if (isSubmitting()) {
              <mat-icon class="animate-spin text-sm" style="width: 18px; height: 18px; font-size: 18px;">refresh</mat-icon>
              Creando...
            } @else {
              Crear Proyecto
            }
          </button>
        </div>
      </div>
    </div>
  `
})
export class NewProjectModalComponent {
  projectService = inject(ProjectService);
  
  closeModal = output<void>();

  projectName = signal('');
  projectDescription = signal('');
  startDate = signal(new Date().toISOString().split('T')[0]);
  estimatedEndDate = signal(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  
  isSubmitting = signal(false);

  isValid() {
    return this.projectName().trim().length > 0 && this.startDate() && this.estimatedEndDate();
  }

  async createProject() {
    if (!this.isValid()) return;
    
    this.isSubmitting.set(true);
    try {
      await this.projectService.createProject(
        this.projectName().trim(),
        this.projectDescription().trim(),
        new Date(this.startDate()),
        new Date(this.estimatedEndDate())
      );
      this.closeModal.emit();
    } catch (error) {
      console.error('Error creating project:', error);
    } finally {
      this.isSubmitting.set(false);
    }
  }
}

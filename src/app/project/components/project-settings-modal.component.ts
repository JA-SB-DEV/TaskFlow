import { ChangeDetectionStrategy, Component, inject, output, signal, input, effect, computed } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { ProjectService } from '../../core/services/project.service';
import { AuthService } from '../../core/auth.service';
import { Project, ProjectStatus } from '../../core/models/domain.models';

@Component({
  selector: 'app-project-settings-modal',
  standalone: true,
  imports: [MatIconModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 bg-gray-900/50 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between shrink-0">
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Configuración del Proyecto</h2>
          <button 
            (click)="closeModal.emit()"
            class="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-700 transition-colors"
          >
            <mat-icon class="text-[20px] w-[20px] h-[20px]">close</mat-icon>
          </button>
        </div>

        <div class="p-6 overflow-y-auto flex-1">
          <div class="space-y-4">
            <div>
              <label for="projectName" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre del Proyecto</label>
              <input 
                id="projectName"
                type="text" 
                [(ngModel)]="projectName"
                [disabled]="!canEdit()"
                placeholder="Ej: Rediseño del sitio web"
                class="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white transition-colors disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800"
              >
            </div>
            
            <div>
              <label for="projectDesc" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción (opcional)</label>
              <textarea 
                id="projectDesc"
                [(ngModel)]="projectDesc"
                [disabled]="!canEdit()"
                placeholder="Agrega una descripción más detallada..."
                rows="3"
                class="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white transition-colors resize-none disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800"
              ></textarea>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label for="startDate" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha de Inicio</label>
                <input 
                  id="startDate"
                  type="date" 
                  [(ngModel)]="startDate"
                  [disabled]="!canEdit()"
                  class="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white transition-colors disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800"
                >
              </div>
              <div>
                <label for="endDate" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha Estimada Fin</label>
                <input 
                  id="endDate"
                  type="date" 
                  [(ngModel)]="endDate"
                  [disabled]="!canEdit()"
                  class="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white transition-colors disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800"
                >
              </div>
            </div>

            <div>
              <label for="status" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado</label>
              <select 
                id="status"
                [(ngModel)]="status"
                [disabled]="!canEdit()"
                class="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white transition-colors disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800"
              >
                <option value="PLANIFICADO">Planificado</option>
                <option value="EN_PROGRESO">En Progreso</option>
                <option value="PAUSADO">Pausado</option>
                <option value="COMPLETADO">Completado</option>
                <option value="ARCHIVADO">Archivado</option>
              </select>
            </div>
            
            <div class="pt-4 mt-4 border-t border-gray-100 dark:border-gray-700">
              <h3 class="text-sm font-medium text-gray-900 dark:text-white mb-2">Clonar Proyecto</h3>
              <p class="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Crea una copia de este proyecto con su estructura de tableros y columnas, pero sin las tareas.
              </p>
              <div class="flex gap-2 mb-4">
                <input 
                  type="text" 
                  #cloneNameInput
                  [value]="project().name + ' (Copia)'"
                  class="flex-1 px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Nombre del nuevo proyecto"
                />
                <button 
                  (click)="cloneProject(cloneNameInput.value)"
                  [disabled]="isCloning()"
                  class="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/30 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  @if (isCloning()) {
                    <mat-icon class="animate-spin text-[18px] w-[18px] h-[18px]">refresh</mat-icon>
                  } @else {
                    <mat-icon class="text-[18px] w-[18px] h-[18px]">content_copy</mat-icon>
                  }
                  Clonar
                </button>
              </div>

              @if (canEdit()) {
                <h3 class="text-sm font-medium text-red-600 dark:text-red-400 mb-2">Zona de Peligro</h3>
                @if (!isConfirmingDelete()) {
                  <button 
                    (click)="isConfirmingDelete.set(true)"
                    class="w-full flex items-center justify-center gap-2 bg-white dark:bg-gray-800 border border-red-300 dark:border-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    <mat-icon class="text-[18px] w-[18px] h-[18px]">delete</mat-icon>
                    Eliminar Proyecto
                  </button>
                } @else {
                  <div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <p class="text-sm text-red-700 dark:text-red-400 font-medium mb-3">¿Estás seguro? Esta acción no se puede deshacer.</p>
                    <div class="flex gap-2">
                      <button 
                        (click)="deleteProject()"
                        class="flex-1 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
                      >
                        Sí, eliminar
                      </button>
                      <button 
                        (click)="isConfirmingDelete.set(false)"
                        class="flex-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                }
              }
            </div>
          </div>
        </div>

        <div class="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-3 shrink-0">
          <button 
            (click)="closeModal.emit()"
            class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          @if (canEdit()) {
            <button 
              (click)="saveProject()"
              [disabled]="!projectName().trim() || isSubmitting()"
              class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
            >
              @if (isSubmitting()) {
                <mat-icon class="animate-spin text-[18px] w-[18px] h-[18px]">refresh</mat-icon>
                Guardando...
              } @else {
                Guardar Cambios
              }
            </button>
          }
        </div>
      </div>
    </div>
  `
})
export class ProjectSettingsModalComponent {
  projectService = inject(ProjectService);
  authService = inject(AuthService);
  
  closeModal = output<void>();
  project = input.required<Project>();

  projectName = signal('');
  projectDesc = signal('');
  startDate = signal('');
  endDate = signal('');
  status = signal('PLANIFICADO');
  isSubmitting = signal(false);
  isConfirmingDelete = signal(false);
  isCloning = signal(false);

  canEdit = computed(() => {
    const user = this.authService.currentUser();
    const p = this.project();
    if (!user || !p) return false;
    
    if (p.ownerId === user.id) return true;
    
    const member = p.members?.find(m => m.userId === user.id);
    return member?.role === 'admin';
  });

  constructor() {
    effect(() => {
      const p = this.project();
      if (p) {
        this.projectName.set(p.name);
        this.projectDesc.set(p.description || '');
        this.startDate.set(this.formatDate(p.startDate));
        this.endDate.set(this.formatDate(p.estimatedEndDate));
        this.status.set(p.status);
      }
    });
  }

  private formatDate(date: Date): string {
    if (!date) return '';
    const d = new Date(date);
    const month = '' + (d.getMonth() + 1);
    const day = '' + d.getDate();
    const year = d.getFullYear();

    return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
  }

  async saveProject() {
    if (!this.canEdit()) return;
    
    const title = this.projectName().trim();
    if (title && !this.isSubmitting()) {
      this.isSubmitting.set(true);
      try {
        await this.projectService.updateProject(this.project().id, {
          name: title,
          description: this.projectDesc().trim(),
          startDate: new Date(this.startDate()),
          estimatedEndDate: new Date(this.endDate()),
          status: this.status() as ProjectStatus
        });
        this.closeModal.emit();
      } catch (error) {
        console.error('Error updating project', error);
      } finally {
        this.isSubmitting.set(false);
      }
    }
  }

  async cloneProject(newName: string) {
    if (!newName.trim() || this.isCloning()) return;
    
    this.isCloning.set(true);
    try {
      await this.projectService.cloneProject(this.project().id, newName.trim());
      this.closeModal.emit();
    } catch (error) {
      console.error('Error cloning project', error);
    } finally {
      this.isCloning.set(false);
    }
  }

  async deleteProject() {
    if (!this.canEdit()) return;
    
    try {
      await this.projectService.deleteProject(this.project().id);
      this.projectService.setCurrentProject(null);
      this.closeModal.emit();
    } catch (error) {
      console.error('Error deleting project', error);
    }
  }
}

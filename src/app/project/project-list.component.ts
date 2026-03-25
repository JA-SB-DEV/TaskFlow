import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe, NgClass } from '@angular/common';
import { ProjectService } from '../core/services/project.service';
import { NewProjectModalComponent } from './components/new-project-modal.component';
import { Project } from '../core/models/domain.models';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [MatIconModule, DatePipe, NgClass, NewProjectModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col bg-white dark:bg-gray-900 transition-colors duration-200">
      <!-- Header -->
      <header class="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between shrink-0">
        <div>
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Proyectos</h1>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Gestiona tus proyectos y su progreso</p>
        </div>
        <div class="flex items-center gap-3">
          <button 
            (click)="isNewProjectModalOpen.set(true)"
            class="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <mat-icon class="text-[18px] w-[18px] h-[18px]">add</mat-icon>
            Nuevo Proyecto
          </button>
        </div>
      </header>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto p-6">
        @if (projectService.isLoading() && projectService.projects().length === 0) {
          <div class="flex items-center justify-center h-64">
            <mat-icon class="animate-spin text-indigo-500 text-4xl w-10 h-10">refresh</mat-icon>
          </div>
        } @else if (projectService.projects().length === 0) {
          <div class="flex flex-col items-center justify-center h-64 text-center max-w-md mx-auto">
            <div class="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
              <mat-icon class="text-gray-400 dark:text-gray-500 text-3xl w-8 h-8">folder_open</mat-icon>
            </div>
            <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">No hay proyectos</h3>
            <p class="text-sm text-gray-500 dark:text-gray-400 mb-6">Crea tu primer proyecto para empezar a organizar tu trabajo y colaborar con tu equipo.</p>
            <button 
              (click)="isNewProjectModalOpen.set(true)"
              class="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
            >
              <mat-icon class="text-[18px] w-[18px] h-[18px]">add</mat-icon>
              Crear Proyecto
            </button>
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            @for (project of projectService.projects(); track project.id) {
              <div 
                class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col cursor-pointer group outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                (click)="openProject(project)"
                (keydown.enter)="openProject(project)"
                (keydown.space)="openProject(project)"
                tabindex="0"
                role="button"
              >
                <div class="p-5 flex-1">
                  <div class="flex items-start justify-between mb-3">
                    <h3 class="text-lg font-semibold text-gray-900 dark:text-white truncate pr-4 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{{ project.name }}</h3>
                    <span 
                      class="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full shrink-0"
                      [ngClass]="getStatusColor(project.status)"
                    >
                      {{ project.status }}
                    </span>
                  </div>
                  
                  @if (project.description) {
                    <p class="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-4">{{ project.description }}</p>
                  } @else {
                    <p class="text-sm text-gray-400 dark:text-gray-500 italic mb-4">Sin descripción</p>
                  }

                  <div class="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mb-4">
                    <div class="flex items-center gap-1.5" title="Fecha de inicio">
                      <mat-icon class="text-[14px] w-[14px] h-[14px]">calendar_today</mat-icon>
                      <span>{{ project.startDate | date:'mediumDate' }}</span>
                    </div>
                    <div class="flex items-center gap-1.5" title="Fecha estimada fin">
                      <mat-icon class="text-[14px] w-[14px] h-[14px]">event</mat-icon>
                      <span>{{ project.estimatedEndDate | date:'mediumDate' }}</span>
                    </div>
                  </div>

                  <!-- Progress Bar -->
                  <div class="mt-auto">
                    <div class="flex items-center justify-between text-xs mb-1.5">
                      <span class="font-medium text-gray-700 dark:text-gray-300">Progreso</span>
                      <span class="text-gray-500 dark:text-gray-400">{{ getProgress(project) }}%</span>
                    </div>
                    <div class="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                      <div class="bg-indigo-500 h-1.5 rounded-full transition-all duration-500" [style.width.%]="getProgress(project)"></div>
                    </div>
                  </div>
                </div>
                
                <div class="px-5 py-3 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
                  <div class="flex -space-x-2 overflow-hidden">
                    <!-- Avatars placeholder -->
                    <div class="inline-block h-6 w-6 rounded-full ring-2 ring-white dark:ring-gray-800 bg-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-700">
                      {{ project.memberIds.length }}
                    </div>
                  </div>
                  
                  <div class="flex items-center gap-1">
                    <button 
                      class="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"
                      title="Opciones"
                      (click)="$event.stopPropagation()"
                    >
                      <mat-icon class="text-[18px] w-[18px] h-[18px]">more_vert</mat-icon>
                    </button>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>

    @if (isNewProjectModalOpen()) {
      <app-new-project-modal (closeModal)="isNewProjectModalOpen.set(false)" />
    }
  `
})
export class ProjectListComponent {
  projectService = inject(ProjectService);
  
  isNewProjectModalOpen = signal(false);

  openProject(project: Project) {
    this.projectService.setCurrentProject(project.id);
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'PLANIFICADO': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'EN_PROGRESO': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'PAUSADO': return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
      case 'COMPLETADO': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      case 'ARCHIVADO': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
    }
  }

  getProgress(project: Project): number {
    if (!project.totalTasks) return 0;
    return Math.round(((project.completedTasks || 0) / project.totalTasks) * 100);
  }
}

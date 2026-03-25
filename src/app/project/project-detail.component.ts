import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { NgClass } from '@angular/common';
import { ProjectService } from '../core/services/project.service';
import { BoardService } from '../core/services/board.service';
import { BoardComponent } from '../board/board.component';
import { NewBoardModalComponent } from '../board/components/new-board-modal.component';
import { ProjectSettingsModalComponent } from './components/project-settings-modal.component';
import { ProjectMembersModalComponent } from './components/project-members-modal.component';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [MatIconModule, NgClass, BoardComponent, NewBoardModalComponent, ProjectSettingsModalComponent, ProjectMembersModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col bg-white dark:bg-gray-900 transition-colors duration-200">
      @if (projectService.currentProject(); as project) {
        <!-- Header -->
        <header class="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-4">
            <button 
              (click)="projectService.setCurrentProject(null)"
              class="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="Volver a proyectos"
            >
              <mat-icon>arrow_back</mat-icon>
            </button>
            <div>
              <div class="flex items-center gap-3">
                <h1 class="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{{ project.name }}</h1>
                <span 
                  class="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full"
                  [ngClass]="getStatusColor(project.status)"
                >
                  {{ project.status }}
                </span>
              </div>
              @if (project.description) {
                <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">{{ project.description }}</p>
              }
            </div>
          </div>
          
          <div class="flex items-center gap-3">
            <button 
              (click)="isMembersModalOpen.set(true)"
              class="flex items-center gap-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
              title="Miembros del proyecto"
            >
              <mat-icon class="text-[18px] w-[18px] h-[18px]">group</mat-icon>
              Miembros
            </button>
            <button 
              (click)="isSettingsModalOpen.set(true)"
              class="flex items-center gap-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
              title="Configuración del proyecto"
            >
              <mat-icon class="text-[18px] w-[18px] h-[18px]">settings</mat-icon>
              Configuración
            </button>
            @if (project.status !== 'ARCHIVADO') {
              <button 
                (click)="isNewBoardModalOpen.set(true)"
                class="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
              >
                <mat-icon class="text-[18px] w-[18px] h-[18px]">add</mat-icon>
                Nuevo Tablero
              </button>
            }
          </div>
        </header>

        <!-- Content -->
        <div class="flex-1 overflow-hidden relative">
          @if (boardService.currentBoard()) {
            <div class="h-full p-6">
              <app-board />
            </div>
          } @else {
            <div class="h-full overflow-y-auto p-6">
              <div class="mb-6 flex items-center justify-between">
                <h2 class="text-lg font-semibold text-gray-800 dark:text-white">Tableros del Proyecto</h2>
              </div>
              
              @if (boardService.userBoards().length === 0) {
                <div class="flex flex-col items-center justify-center h-64 text-center max-w-md mx-auto border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
                  <div class="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                    <mat-icon class="text-gray-400 dark:text-gray-500 text-3xl w-8 h-8">view_kanban</mat-icon>
                  </div>
                  <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">No hay tableros</h3>
                  <p class="text-sm text-gray-500 dark:text-gray-400 mb-6">Crea un tablero para empezar a organizar las tareas de este proyecto.</p>
                  @if (project.status !== 'ARCHIVADO') {
                    <button 
                      (click)="isNewBoardModalOpen.set(true)"
                      class="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
                    >
                      <mat-icon class="text-[18px] w-[18px] h-[18px]">add</mat-icon>
                      Crear Tablero
                    </button>
                  }
                </div>
              } @else {
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  @for (board of boardService.userBoards(); track board.id) {
                    <div 
                      class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer group flex flex-col h-32 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      (click)="boardService.loadBoard(board.id)"
                      (keydown.enter)="boardService.loadBoard(board.id)"
                      (keydown.space)="boardService.loadBoard(board.id)"
                      tabindex="0"
                      role="button"
                    >
                      <div class="h-2 w-full" [ngClass]="board.colorClass || 'bg-indigo-600'"></div>
                      <div class="p-4 flex-1 flex flex-col justify-center">
                        <h3 class="text-base font-semibold text-gray-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{{ board.name }}</h3>
                        @if (board.description) {
                          <p class="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mt-1">{{ board.description }}</p>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
    </div>

    @if (isNewBoardModalOpen()) {
      <app-new-board-modal 
        [projectId]="projectService.currentProject()?.id" 
        (closeModal)="isNewBoardModalOpen.set(false)" 
      />
    }

    @if (isSettingsModalOpen() && projectService.currentProject()) {
      <app-project-settings-modal 
        [project]="projectService.currentProject()!" 
        (closeModal)="isSettingsModalOpen.set(false)" 
      />
    }

    @if (isMembersModalOpen() && projectService.currentProject()) {
      <app-project-members-modal 
        [project]="projectService.currentProject()!" 
        (closeModal)="isMembersModalOpen.set(false)" 
      />
    }
  `
})
export class ProjectDetailComponent {
  projectService = inject(ProjectService);
  boardService = inject(BoardService);
  
  isNewBoardModalOpen = signal(false);
  isSettingsModalOpen = signal(false);
  isMembersModalOpen = signal(false);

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
}

import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { BoardService } from '../core/services/board.service';
import { ProjectService } from '../core/services/project.service';
import { ListComponent } from './components/list.component';
import { TaskDetailsComponent } from './components/task-details.component';
import { NewTaskModalComponent } from './components/new-task-modal.component';
import { BoardSettingsModalComponent } from './components/board-settings-modal.component';
import { LabelManagementModalComponent } from './components/label-management-modal.component';
import { ShareBoardModalComponent } from './components/share-board-modal.component';
import { List } from '../core/models/domain.models';

@Component({
  selector: 'app-board',
  standalone: true,
  imports: [MatIconModule, DragDropModule, ListComponent, TaskDetailsComponent, NewTaskModalComponent, BoardSettingsModalComponent, LabelManagementModalComponent, ShareBoardModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col relative">
      <!-- Header del Tablero -->
      <div class="mb-6 flex items-center justify-between shrink-0">
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{{ boardService.boardName() }}</h2>
            <button 
              (click)="isSettingsModalOpen.set(true)"
              class="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-800 transition-colors"
              title="Configuración del tablero"
            >
              <mat-icon class="text-[20px] w-[20px] h-[20px]">settings</mat-icon>
            </button>
            <button 
              (click)="isLabelModalOpen.set(true)"
              class="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-800 transition-colors"
              title="Gestionar etiquetas"
            >
              <mat-icon class="text-[20px] w-[20px] h-[20px]">label</mat-icon>
            </button>
          </div>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">{{ boardService.currentBoard()?.description || 'Gestiona tus tareas y proyectos aquí.' }}</p>
        </div>
        <div class="flex items-center gap-3">
          <div class="flex -space-x-2 mr-2">
            @for (member of boardService.currentBoard()?.members?.slice(0, 3); track member.userId) {
              <img 
                [src]="member.avatarUrl || 'https://ui-avatars.com/api/?name=' + member.name" 
                [alt]="member.name"
                class="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-gray-200 dark:bg-gray-700"
                referrerpolicy="no-referrer"
                [title]="member.name"
              >
            }
            @if ((boardService.currentBoard()?.members?.length || 0) > 3) {
              <div class="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-xs font-medium text-gray-600 dark:text-gray-300">
                +{{ (boardService.currentBoard()?.members?.length || 0) - 3 }}
              </div>
            }
          </div>
          <button 
            (click)="isShareModalOpen.set(true)"
            class="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <mat-icon class="text-[18px] w-[18px] h-[18px]">share</mat-icon>
            Compartir
          </button>
          @if (projectService.currentProject()?.status !== 'ARCHIVADO') {
            <button 
              (click)="addQuickTask()"
              class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-sm transition-colors flex items-center gap-2"
            >
              <mat-icon class="text-sm" style="width: 18px; height: 18px; font-size: 18px;">add</mat-icon>
              Nueva Tarea
            </button>
          }
        </div>
      </div>

      <!-- Área de Listas (Kanban) -->
      @if (boardService.isLoading()) {
        <div class="flex-1 flex items-center justify-center">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      } @else {
        <!-- cdkDropListGroup conecta automáticamente todas las listas de tareas dentro de él -->
        <div 
          class="flex-1 overflow-x-auto overflow-y-hidden pb-4 flex items-start gap-4"
          cdkDropListGroup
          cdkDropList
          cdkDropListOrientation="horizontal"
          (cdkDropListDropped)="dropList($event)"
        >
          @for (list of boardService.lists(); track list.id) {
            <div cdkDrag [cdkDragData]="list" class="h-full">
              <!-- Placeholder para la lista -->
              <div *cdkDragPlaceholder class="bg-gray-200/50 dark:bg-gray-700/50 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl w-72 h-full transition-all"></div>
              
              <app-list [list]="list" />
            </div>
          }

          <!-- Añadir Lista -->
          @if (projectService.currentProject()?.status !== 'ARCHIVADO') {
            @if (isAddingList()) {
              <div class="shrink-0 w-72 bg-gray-100 dark:bg-gray-800 rounded-xl p-2 shadow-sm border border-gray-200 dark:border-gray-700">
                <input 
                  #newListInput
                  type="text"
                  class="w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-2 transition-colors"
                  placeholder="Introduce el título de la lista..."
                  (keydown.enter)="addList(newListInput.value)"
                  (keydown.escape)="isAddingList.set(false)"
                />
                <div class="flex items-center gap-2">
                  <button 
                    class="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                    (click)="addList(newListInput.value)"
                  >
                    Añadir lista
                  </button>
                  <button 
                    class="w-8 h-8 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    (click)="isAddingList.set(false)"
                  >
                    <mat-icon class="text-[18px] w-[18px] h-[18px]">close</mat-icon>
                  </button>
                </div>
              </div>
            } @else {
              <button 
                (click)="isAddingList.set(true)"
                class="shrink-0 w-72 bg-white/50 dark:bg-gray-800/50 hover:bg-white/80 dark:hover:bg-gray-800/80 border border-gray-200 dark:border-gray-700 border-dashed rounded-xl h-12 flex items-center gap-2 px-4 text-sm font-medium text-gray-600 dark:text-gray-400 transition-colors"
              >
                <mat-icon class="text-[18px] w-[18px] h-[18px]">add</mat-icon>
                Añadir otra lista
              </button>
            }
          }
        </div>
      }

      <!-- Modal de Detalles de Tarea -->
      @if (boardService.selectedTask()) {
        <app-task-details />
      }

      <!-- Modal de Nueva Tarea -->
      @if (isNewTaskModalOpen()) {
        <app-new-task-modal (closeModal)="isNewTaskModalOpen.set(false)" />
      }

      <!-- Modal de Configuración del Tablero -->
      @if (isSettingsModalOpen() && boardService.currentBoard()) {
        <app-board-settings-modal 
          [board]="boardService.currentBoard()!" 
          (closeModal)="isSettingsModalOpen.set(false)" 
        />
      }

      <!-- Modal de Gestión de Etiquetas -->
      @if (isLabelModalOpen() && boardService.currentBoard()) {
        <app-label-management-modal 
          [board]="boardService.currentBoard()!" 
          (closeModal)="isLabelModalOpen.set(false)" 
        />
      }

      <!-- Modal de Compartir Tablero -->
      @if (isShareModalOpen() && boardService.currentBoard()) {
        <app-share-board-modal 
          [board]="boardService.currentBoard()!" 
          (closeModal)="isShareModalOpen.set(false)" 
        />
      }
    </div>
  `
})
export class BoardComponent {
  boardService = inject(BoardService);
  projectService = inject(ProjectService);
  isAddingList = signal(false);
  isNewTaskModalOpen = signal(false);
  isSettingsModalOpen = signal(false);
  isLabelModalOpen = signal(false);
  isShareModalOpen = signal(false);

  dropList(event: CdkDragDrop<List[]>) {
    if (event.previousIndex !== event.currentIndex) {
      this.boardService.moveList(event.previousIndex, event.currentIndex);
    }
  }

  addList(title: string) {
    if (title.trim()) {
      this.boardService.addList(title.trim());
      this.isAddingList.set(false);
    }
  }

  addQuickTask() {
    const lists = this.boardService.lists();
    if (lists.length > 0) {
      this.isNewTaskModalOpen.set(true);
    } else {
      // No hay listas, mostramos un mensaje sutil
      console.warn('Primero debes crear una lista para añadir tareas.');
    }
  }
}

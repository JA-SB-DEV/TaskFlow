import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { List, Task } from '../../core/models/domain.models';
import { TaskCardComponent } from './task-card.component';
import { BoardService } from '../../core/services/board.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-list',
  standalone: true,
  imports: [MatIconModule, DragDropModule, TaskCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-gray-100/80 dark:bg-gray-800/80 rounded-xl w-72 max-h-full flex flex-col shrink-0 border border-gray-200/50 dark:border-gray-700/50 shadow-sm transition-colors duration-200">
      <!-- Cabecera de la lista -->
      <div class="p-3 flex items-center justify-between cursor-grab active:cursor-grabbing" cdkDragHandle>
        <h3 class="font-semibold text-gray-700 dark:text-gray-200 text-sm">{{ list().title }}</h3>
        <div class="flex items-center gap-1">
          <span class="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">
            {{ list().tasks.length }}
          </span>
          <button class="w-6 h-6 rounded hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400 transition-colors">
            <mat-icon class="text-[18px] w-[18px] h-[18px]">more_horiz</mat-icon>
          </button>
        </div>
      </div>

      <!-- Contenedor de tareas (Drop Zone) -->
      <div 
        class="flex-1 overflow-y-auto overflow-x-hidden p-2 pt-0 space-y-2 min-h-[50px]"
        id="{{ list().id }}"
        cdkDropList
        [cdkDropListData]="list().tasks"
        (cdkDropListDropped)="dropTask($event)"
      >
        @for (task of list().tasks; track task.id) {
          <div cdkDrag [cdkDragData]="task">
            <!-- Placeholder customizado para cuando se arrastra -->
            <div *cdkDragPlaceholder class="bg-gray-200/50 dark:bg-gray-700/50 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg h-20 mb-2 transition-all"></div>
            
            <app-task-card [task]="task" />
          </div>
        }
      </div>

      <!-- Pie de la lista (Añadir tarea) -->
      <div class="p-2 pt-0">
        @if (isAddingTask()) {
          <div class="bg-white dark:bg-gray-800 p-2 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 mb-2">
            <textarea
              #newTaskInput
              class="w-full text-sm text-gray-800 dark:text-gray-200 bg-transparent border-none focus:ring-0 resize-none outline-none"
              rows="2"
              placeholder="Introduce un título para esta tarea..."
              (keydown.enter)="$event.preventDefault(); addTask(newTaskInput.value)"
              (keydown.escape)="isAddingTask.set(false)"
            ></textarea>
            <div class="flex items-center gap-2 mt-2">
              <button 
                class="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
                (click)="addTask(newTaskInput.value)"
              >
                Añadir tarea
              </button>
              <button 
                class="w-8 h-8 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
                (click)="isAddingTask.set(false)"
              >
                <mat-icon class="text-[18px] w-[18px] h-[18px]">close</mat-icon>
              </button>
            </div>
          </div>
        } @else {
          <button 
            (click)="isAddingTask.set(true)"
            class="w-full flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <mat-icon class="text-[18px] w-[18px] h-[18px]">add</mat-icon>
            Añadir tarea
          </button>
        }
      </div>
    </div>
  `
})
export class ListComponent {
  list = input.required<List>();
  private boardService = inject(BoardService);
  private authService = inject(AuthService);
  isAddingTask = signal(false);

  dropTask(event: CdkDragDrop<Task[]>) {
    // Si la soltamos en el mismo lugar, no hacemos nada
    if (event.previousContainer === event.container && event.previousIndex === event.currentIndex) {
      return;
    }

    // Llamamos al servicio para que actualice el estado global de forma inmutable
    const taskId = event.item.data.id;
    this.boardService.moveTask(
      event.previousContainer.id, // ID de la lista origen
      event.container.id,         // ID de la lista destino
      event.previousIndex,        // Índice original
      event.currentIndex,         // Índice nuevo
      taskId                      // ID de la tarea
    );
  }

  addTask(title: string) {
    if (title.trim()) {
      const currentUser = this.authService.currentUser();
      const reporterId = currentUser ? currentUser.id : 'user-1';
      this.boardService.addTask(this.list().id, title.trim(), reporterId);
      this.isAddingTask.set(false);
    }
  }
}

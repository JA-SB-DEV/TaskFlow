import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { BoardService } from '../../core/services/board.service';
import { AuthService } from '../../core/auth.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-new-task-modal',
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
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white">Nueva Tarea</h2>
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
            <label for="taskTitle" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Título de la tarea</label>
            <input 
              id="taskTitle"
              type="text" 
              [ngModel]="taskTitle()"
              (ngModelChange)="taskTitle.set($event)"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
              placeholder="Ej. Diseñar la nueva landing page"
              (keydown.enter)="saveTask()"
            >
          </div>

          <div>
            <label for="listSelect" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Lista</label>
            <select 
              id="listSelect"
              [ngModel]="selectedListId()"
              (ngModelChange)="selectedListId.set($event)"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
            >
              @for (list of boardService.lists(); track list.id) {
                <option [value]="list.id">{{ list.title }}</option>
              }
            </select>
          </div>

          <div>
            <label for="dueDate" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha de Vencimiento (Opcional)</label>
            <input 
              id="dueDate"
              type="date" 
              [ngModel]="dueDate()"
              (ngModelChange)="dueDate.set($event)"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
            >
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
            (click)="saveTask()"
            [disabled]="!taskTitle().trim() || !selectedListId()"
            class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Crear Tarea
          </button>
        </div>
      </div>
    </div>
  `
})
export class NewTaskModalComponent {
  boardService = inject(BoardService);
  authService = inject(AuthService);
  closeModal = output<void>();

  taskTitle = signal('');
  selectedListId = signal<string | null>(null);
  dueDate = signal('');

  constructor() {
    const lists = this.boardService.lists();
    if (lists.length > 0) {
      this.selectedListId.set(lists[0].id);
    }
  }

  saveTask() {
    const title = this.taskTitle().trim();
    const listId = this.selectedListId();
    const dateStr = this.dueDate();
    
    if (title && listId) {
      const currentUser = this.authService.currentUser();
      const reporterId = currentUser ? currentUser.id : 'user-1';
      const dueDate = dateStr ? new Date(dateStr + 'T12:00:00') : undefined;
      
      this.boardService.addTask(listId, title, reporterId, dueDate);
      this.closeModal.emit();
    }
  }
}

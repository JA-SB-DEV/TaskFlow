import { ChangeDetectionStrategy, Component, inject, output, signal, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { BoardService } from '../../core/services/board.service';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-new-board-modal',
  standalone: true,
  imports: [MatIconModule, FormsModule, NgClass],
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
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white">Nuevo Tablero</h2>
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
            <label for="boardTitle" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Título del tablero *</label>
            <input 
              id="boardTitle"
              type="text" 
              [ngModel]="boardTitle()"
              (ngModelChange)="boardTitle.set($event)"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
              placeholder="Ej. Proyecto Alpha"
              (keydown.enter)="saveBoard()"
            >
          </div>

          <div>
            <label for="boardDesc" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción (opcional)</label>
            <textarea 
              id="boardDesc"
              [ngModel]="boardDesc()"
              (ngModelChange)="boardDesc.set($event)"
              rows="2"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors resize-none"
              placeholder="¿De qué trata este tablero?"
            ></textarea>
          </div>

          <div>
            <span class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Color de fondo</span>
            <div class="flex flex-wrap gap-2">
              @for (color of availableColors; track color) {
                <button 
                  type="button"
                  (click)="selectedColor.set(color)"
                  class="w-8 h-8 rounded-lg shadow-sm border-2 transition-all"
                  [ngClass]="[color, selectedColor() === color ? 'border-gray-800 dark:border-white scale-110' : 'border-transparent hover:scale-105']"
                  [attr.aria-label]="'Seleccionar color ' + color"
                >
                  <span class="sr-only">{{ color }}</span>
                </button>
              }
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
            (click)="saveBoard()"
            [disabled]="!boardTitle().trim()"
            class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Crear Tablero
          </button>
        </div>
      </div>
    </div>
  `
})
export class NewBoardModalComponent {
  boardService = inject(BoardService);
  closeModal = output<void>();
  projectId = input<string>();

  boardTitle = signal('');
  boardDesc = signal('');
  selectedColor = signal('bg-indigo-600');

  availableColors = [
    'bg-indigo-600',
    'bg-blue-600',
    'bg-emerald-600',
    'bg-amber-500',
    'bg-rose-600',
    'bg-purple-600',
    'bg-gray-800',
    'bg-teal-600'
  ];

  saveBoard() {
    const title = this.boardTitle().trim();
    if (title) {
      this.boardService.createBoard({
        name: title,
        description: this.boardDesc().trim(),
        colorClass: this.selectedColor(),
        projectId: this.projectId()
      });
      this.closeModal.emit();
    }
  }
}

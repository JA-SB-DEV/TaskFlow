import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal, computed } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { BoardService } from '../../core/services/board.service';
import { AuthService } from '../../core/auth.service';
import { NgClass } from '@angular/common';
import { Board } from '../../core/models/domain.models';

@Component({
  selector: 'app-board-settings-modal',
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
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white">Configuración del Tablero</h2>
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
              [disabled]="!canEdit()"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800"
              (keydown.enter)="saveBoard()"
            >
          </div>

          <div>
            <label for="boardDesc" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción</label>
            <textarea 
              id="boardDesc"
              [ngModel]="boardDesc()"
              (ngModelChange)="boardDesc.set($event)"
              [disabled]="!canEdit()"
              rows="2"
              class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors resize-none disabled:opacity-50 disabled:bg-gray-100 dark:disabled:bg-gray-800"
            ></textarea>
          </div>

          <div>
            <span class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Color de fondo</span>
            <div class="flex flex-wrap gap-2">
              @for (color of availableColors; track color) {
                <button 
                  type="button"
                  (click)="canEdit() ? selectedColor.set(color) : null"
                  class="w-8 h-8 rounded-lg shadow-sm border-2 transition-all"
                  [ngClass]="[color, selectedColor() === color ? 'border-gray-800 dark:border-white scale-110' : 'border-transparent hover:scale-105', !canEdit() ? 'opacity-50 cursor-not-allowed' : '']"
                  [attr.aria-label]="'Seleccionar color ' + color"
                >
                  <span class="sr-only">{{ color }}</span>
                </button>
              }
            </div>
          </div>

          <!-- Danger Zone -->
          @if (canEdit()) {
            <div class="pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
              <h3 class="text-sm font-medium text-red-600 dark:text-red-400 mb-2">Zona de Peligro</h3>
              @if (!isConfirmingDelete()) {
                <button 
                  (click)="isConfirmingDelete.set(true)"
                  class="w-full px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors flex items-center justify-center gap-2"
                >
                  <mat-icon class="text-sm" style="width: 18px; height: 18px; font-size: 18px;">delete</mat-icon>
                  Eliminar este tablero
                </button>
              } @else {
                <div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <p class="text-sm text-red-700 dark:text-red-400 font-medium mb-3">¿Estás seguro? Esta acción no se puede deshacer.</p>
                  <div class="flex gap-2">
                    <button 
                      (click)="deleteBoard()"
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
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="px-6 py-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-3 transition-colors">
          <button 
            (click)="closeModal.emit()"
            class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancelar
          </button>
          @if (canEdit()) {
            <button 
              (click)="saveBoard()"
              [disabled]="!boardTitle().trim()"
              class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Guardar Cambios
            </button>
          }
        </div>
      </div>
    </div>
  `
})
export class BoardSettingsModalComponent implements OnInit {
  board = input.required<Board>();
  boardService = inject(BoardService);
  authService = inject(AuthService);
  closeModal = output<void>();

  boardTitle = signal('');
  boardDesc = signal('');
  selectedColor = signal('');
  isConfirmingDelete = signal(false);

  canEdit = computed(() => {
    const user = this.authService.currentUser();
    const b = this.board();
    if (!user || !b) return false;
    
    const member = b.members?.find(m => m.userId === user.id);
    return member?.role === 'admin';
  });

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

  ngOnInit() {
    this.boardTitle.set(this.board().name);
    this.boardDesc.set(this.board().description || '');
    this.selectedColor.set(this.board().colorClass || 'bg-indigo-600');
  }

  saveBoard() {
    if (!this.canEdit()) return;
    
    const title = this.boardTitle().trim();
    if (title) {
      this.boardService.updateBoard(this.board().id, {
        name: title,
        description: this.boardDesc().trim(),
        colorClass: this.selectedColor()
      });
      this.closeModal.emit();
    }
  }

  deleteBoard() {
    if (!this.canEdit()) return;
    
    this.boardService.deleteBoard(this.board().id);
    this.closeModal.emit();
  }
}

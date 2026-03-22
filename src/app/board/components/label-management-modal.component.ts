import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { BoardService } from '../../core/services/board.service';
import { NgClass } from '@angular/common';
import { Board, TaskLabel } from '../../core/models/domain.models';

@Component({
  selector: 'app-label-management-modal',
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
        class="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden outline-none transition-colors duration-200 max-h-[90vh]"
        (click)="$event.stopPropagation()"
        (keydown.escape)="closeModal.emit()"
      >
        <!-- Header -->
        <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between shrink-0">
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white">
            {{ isEditing() || isCreating() ? (isCreating() ? 'Nueva Etiqueta' : 'Editar Etiqueta') : 'Etiquetas' }}
          </h2>
          <button 
            (click)="closeModal.emit()"
            class="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-6 overflow-y-auto flex-1">
          
          <!-- List View -->
          @if (!isEditing() && !isCreating()) {
            <div class="space-y-3">
              @for (label of board().labels; track label.id) {
                <div class="flex items-center justify-between group">
                  <div class="px-3 py-1 rounded-md text-sm font-medium {{ label.colorClass }}">
                    {{ label.name }}
                  </div>
                  <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      (click)="startEdit(label)"
                      class="w-8 h-8 rounded flex items-center justify-center text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"
                      title="Editar etiqueta"
                    >
                      <mat-icon class="text-[18px] w-[18px] h-[18px]">edit</mat-icon>
                    </button>
                    <button 
                      (click)="deleteLabel(label.id)"
                      class="w-8 h-8 rounded flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                      title="Eliminar etiqueta"
                    >
                      <mat-icon class="text-[18px] w-[18px] h-[18px]">delete</mat-icon>
                    </button>
                  </div>
                </div>
              }

              @if (board().labels.length === 0) {
                <div class="text-center py-6">
                  <p class="text-sm text-gray-500 dark:text-gray-400">No hay etiquetas en este tablero.</p>
                </div>
              }

              <button 
                (click)="startCreate()"
                class="w-full mt-4 py-2 px-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:border-indigo-500 hover:text-indigo-600 dark:hover:border-indigo-400 dark:hover:text-indigo-400 transition-colors flex items-center justify-center gap-2"
              >
                <mat-icon class="text-[18px] w-[18px] h-[18px]">add</mat-icon>
                Crear nueva etiqueta
              </button>
            </div>
          }

          <!-- Form View (Create/Edit) -->
          @if (isEditing() || isCreating()) {
            <div class="space-y-4">
              <div>
                <label for="labelName" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre</label>
                <input 
                  id="labelName"
                  type="text" 
                  [ngModel]="formName()"
                  (ngModelChange)="formName.set($event)"
                  class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
                  placeholder="Ej. Urgente, Frontend, Bug..."
                  (keydown.enter)="saveLabel()"
                >
              </div>

              <div>
                <span class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Color</span>
                <div class="grid grid-cols-4 gap-2">
                  @for (color of availableColors; track color.class) {
                    <button 
                      type="button"
                      (click)="formColor.set(color.class)"
                      class="h-8 rounded-md text-xs font-medium flex items-center justify-center transition-all border-2 {{ color.class }}"
                      [ngClass]="formColor() === color.class ? 'border-gray-800 dark:border-white scale-105' : 'border-transparent hover:scale-105'"
                      [attr.aria-label]="'Seleccionar color ' + color.name"
                    >
                      <span class="sr-only">{{ color.name }}</span>
                    </button>
                  }
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Footer -->
        @if (isEditing() || isCreating()) {
          <div class="px-6 py-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-3 shrink-0 transition-colors">
            <button 
              (click)="cancelForm()"
              class="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancelar
            </button>
            <button 
              (click)="saveLabel()"
              [disabled]="!formName().trim() || !formColor()"
              class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Guardar
            </button>
          </div>
        }
      </div>
    </div>
  `
})
export class LabelManagementModalComponent {
  board = input.required<Board>();
  boardService = inject(BoardService);
  closeModal = output<void>();

  isCreating = signal(false);
  isEditing = signal<string | null>(null);

  formName = signal('');
  formColor = signal('');

  availableColors = [
    { name: 'Gris', class: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' },
    { name: 'Rojo', class: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300' },
    { name: 'Naranja', class: 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300' },
    { name: 'Ámbar', class: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300' },
    { name: 'Esmeralda', class: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' },
    { name: 'Cian', class: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/50 dark:text-cyan-300' },
    { name: 'Azul', class: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300' },
    { name: 'Índigo', class: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300' },
    { name: 'Violeta', class: 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300' },
    { name: 'Fucsia', class: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/50 dark:text-fuchsia-300' },
    { name: 'Rosa', class: 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300' },
    { name: 'Lima', class: 'bg-lime-100 text-lime-700 dark:bg-lime-900/50 dark:text-lime-300' }
  ];

  startCreate() {
    this.isCreating.set(true);
    this.isEditing.set(null);
    this.formName.set('');
    this.formColor.set(this.availableColors[0].class);
  }

  startEdit(label: TaskLabel) {
    this.isCreating.set(false);
    this.isEditing.set(label.id);
    this.formName.set(label.name);
    this.formColor.set(label.colorClass);
  }

  cancelForm() {
    this.isCreating.set(false);
    this.isEditing.set(null);
  }

  saveLabel() {
    const name = this.formName().trim();
    const colorClass = this.formColor();

    if (!name || !colorClass) return;

    if (this.isCreating()) {
      this.boardService.addLabel(this.board().id, name, colorClass);
    } else if (this.isEditing()) {
      this.boardService.updateLabel(this.board().id, this.isEditing()!, { name, colorClass });
    }

    this.cancelForm();
  }

  deleteLabel(labelId: string) {
    if (confirm('¿Estás seguro de que deseas eliminar esta etiqueta? Se quitará de todas las tareas.')) {
      this.boardService.deleteLabel(this.board().id, labelId);
    }
  }
}

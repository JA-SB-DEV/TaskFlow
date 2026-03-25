import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { BoardService } from '../../core/services/board.service';
import { NgClass } from '@angular/common';
import { Subtask } from '../../core/models/domain.models';

@Component({
  selector: 'app-task-details',
  standalone: true,
  imports: [MatIconModule, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Backdrop -->
    <div 
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
      (click)="closeModal()"
      (keydown.escape)="closeModal()"
    >
      <!-- Modal Content -->
      <div 
        role="document"
        tabindex="0"
        class="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden outline-none transition-colors duration-200"
        (click)="$event.stopPropagation()"
        (keydown.escape)="closeModal()"
      >
        @if (task()) {
          <!-- Header -->
          <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-start justify-between gap-4 shrink-0">
            <div class="flex-1 flex items-start gap-3">
              <mat-icon class="text-gray-400 dark:text-gray-500 mt-1">web_asset</mat-icon>
              <div class="flex-1">
                <!-- Título Editable -->
                <textarea 
                  #titleInput
                  class="w-full text-xl font-semibold text-gray-800 dark:text-white bg-transparent border-none p-0 focus:ring-0 resize-none overflow-hidden"
                  rows="1"
                  [value]="task()!.title"
                  (blur)="updateTitle(titleInput.value)"
                  (keydown.enter)="$event.preventDefault(); titleInput.blur()"
                ></textarea>
                <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  en la lista <span class="underline">{{ getListName(task()!.listId) }}</span>
                </p>
              </div>
            </div>
            <button 
              (click)="closeModal()"
              class="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300 transition-colors shrink-0"
            >
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <!-- Body -->
          <div class="flex-1 overflow-y-auto p-6 flex flex-col md:flex-row gap-8">
            
            <!-- Columna Principal -->
            <div class="flex-1 space-y-8">
              
              <!-- Etiquetas -->
              @if (task()!.labels.length > 0) {
                <div>
                  <h3 class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Etiquetas</h3>
                  <div class="flex flex-wrap gap-2">
                    @for (label of task()!.labels; track label.id) {
                      <span class="text-xs font-medium px-3 py-1 rounded-md" [ngClass]="label.colorClass">
                        {{ label.name }}
                      </span>
                    }
                    <button class="w-7 h-7 rounded-md bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-500 dark:text-gray-400 transition-colors">
                      <mat-icon class="text-[16px] w-4 h-4">add</mat-icon>
                    </button>
                  </div>
                </div>
              }

              <!-- Descripción -->
              <div>
                <div class="flex items-center gap-3 mb-3">
                  <mat-icon class="text-gray-400 dark:text-gray-500">subject</mat-icon>
                  <h3 class="text-base font-semibold text-gray-800 dark:text-white">Descripción</h3>
                </div>
                <div class="pl-9">
                  <textarea 
                    #descInput
                    class="w-full min-h-[120px] p-3 bg-gray-50 dark:bg-gray-900/50 hover:bg-gray-100 dark:hover:bg-gray-900 focus:bg-white dark:focus:bg-gray-900 border border-transparent focus:border-indigo-300 dark:focus:border-indigo-500 rounded-lg text-sm text-gray-700 dark:text-gray-300 transition-colors resize-y focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/30 outline-none"
                    placeholder="Añade una descripción más detallada..."
                    [value]="task()!.description || ''"
                    (blur)="updateDescription(descInput.value)"
                  ></textarea>
                  <div class="flex gap-2 mt-2">
                    <button 
                      class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-md text-sm font-medium transition-colors"
                      (click)="updateDescription(descInput.value)"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              </div>

              <!-- Checklists -->
              <div class="mt-8">
                <div class="flex items-center justify-between mb-3">
                  <div class="flex items-center gap-3">
                    <mat-icon class="text-gray-400 dark:text-gray-500">check_box</mat-icon>
                    <h3 class="text-base font-semibold text-gray-800 dark:text-white">Subtareas</h3>
                  </div>
                </div>
                
                <div class="pl-9 space-y-3">
                  <!-- Progress bar -->
                  @if (task()!.subtasks && task()!.subtasks!.length > 0) {
                    <div class="flex items-center gap-3 mb-4">
                      <span class="text-xs font-medium text-gray-500 w-8">{{ getSubtasksProgress() }}%</span>
                      <div class="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div class="h-full bg-indigo-500 transition-all duration-300" [style.width.%]="getSubtasksProgress()"></div>
                      </div>
                    </div>
                  }

                  <!-- Subtasks list -->
                  @for (subtask of task()!.subtasks; track subtask.id) {
                    <div class="flex items-center gap-3 group/subtask">
                      <input type="checkbox" [checked]="subtask.completed" (change)="toggleSubtask(subtask.id)" class="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer">
                      <span class="text-sm flex-1 text-gray-700 dark:text-gray-300 transition-all" [class.line-through]="subtask.completed" [class.text-gray-400]="subtask.completed">{{ subtask.title }}</span>
                      <button (click)="deleteSubtask(subtask.id)" class="text-gray-400 hover:text-red-500 opacity-0 group-hover/subtask:opacity-100 transition-opacity">
                        <mat-icon class="text-[18px] w-[18px] h-[18px]">close</mat-icon>
                      </button>
                    </div>
                  }

                  <!-- Add new subtask -->
                  <div class="mt-3">
                    @if (isAddingSubtask()) {
                      <div class="flex items-center gap-2">
                        <input #newSubtaskInput type="text" class="flex-1 text-sm p-2 border border-indigo-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none dark:bg-gray-800 dark:border-gray-600 dark:text-white" placeholder="Añadir un elemento..." (keydown.enter)="addSubtask(newSubtaskInput.value); newSubtaskInput.value = ''">
                        <button (click)="addSubtask(newSubtaskInput.value); newSubtaskInput.value = ''" class="bg-indigo-600 text-white px-3 py-2 rounded-md text-sm font-medium">Añadir</button>
                        <button (click)="isAddingSubtask.set(false)" class="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"><mat-icon>close</mat-icon></button>
                      </div>
                    } @else {
                      <button (click)="isAddingSubtask.set(true)" class="text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 font-medium flex items-center gap-1">
                        <mat-icon class="text-[18px] w-[18px] h-[18px]">add</mat-icon> Añadir un elemento
                      </button>
                    }
                  </div>
                </div>
              </div>

              <!-- Actividad (Mock) -->
              <div>
                <div class="flex items-center gap-3 mb-4">
                  <mat-icon class="text-gray-400 dark:text-gray-500">format_list_bulleted</mat-icon>
                  <h3 class="text-base font-semibold text-gray-800 dark:text-white">Actividad</h3>
                </div>
                <div class="pl-9 space-y-4">
                  <div class="flex gap-3">
                    <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=user1" alt="User avatar" class="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700" />
                    <div class="flex-1">
                      <div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm overflow-hidden focus-within:border-indigo-300 dark:focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-300 dark:focus-within:ring-indigo-500 transition-all">
                        <textarea 
                          class="w-full p-3 text-sm border-none focus:ring-0 resize-none outline-none bg-transparent text-gray-800 dark:text-gray-200" 
                          rows="2" 
                          placeholder="Escribe un comentario..."
                        ></textarea>
                        <div class="bg-gray-50 dark:bg-gray-900/50 px-3 py-2 flex justify-end">
                          <button class="bg-indigo-600 text-white px-3 py-1 rounded text-xs font-medium">Comentar</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <!-- Columna Lateral (Acciones) -->
            <div class="w-full md:w-48 shrink-0 space-y-6">
              
              <!-- Acciones -->
              <div>
                <h3 class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Acciones</h3>
                <div class="space-y-2">
                  <button 
                    (click)="toggleCompleted()"
                    class="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
                    [ngClass]="task()?.completed ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300'"
                  >
                    <mat-icon class="text-[18px] w-[18px] h-[18px]">{{ task()?.completed ? 'check_box' : 'check_box_outline_blank' }}</mat-icon>
                    {{ task()?.completed ? 'Completada' : 'Marcar completada' }}
                  </button>
                  <button class="w-full flex items-center gap-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors">
                    <mat-icon class="text-[18px] w-[18px] h-[18px]">person_add</mat-icon>
                    Miembros
                  </button>
                  <button class="w-full flex items-center gap-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors">
                    <mat-icon class="text-[18px] w-[18px] h-[18px]">label</mat-icon>
                    Etiquetas
                  </button>
                  
                  <!-- Fecha de Vencimiento -->
                  <div class="space-y-1">
                    <label for="dueDateInput" class="text-[10px] font-bold text-gray-400 uppercase px-1">Fecha de Vencimiento</label>
                    <div class="relative group/date">
                      <input 
                        id="dueDateInput"
                        type="date" 
                        #dateInput
                        [value]="formatDate(task()?.dueDate)"
                        (change)="updateDueDate(dateInput.value)"
                        class="w-full pl-9 pr-3 py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors outline-none focus:ring-2 focus:ring-indigo-500 appearance-none cursor-pointer"
                      />
                      <mat-icon class="absolute left-2.5 top-1/2 -translate-y-1/2 text-[18px] w-[18px] h-[18px] text-gray-400 pointer-events-none">schedule</mat-icon>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Prioridad Actual -->
              <div>
                <h3 class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Prioridad</h3>
                <select 
                  #prioritySelect
                  class="w-full bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm rounded-md focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 block p-2 outline-none"
                  [value]="task()!.priority"
                  (change)="updatePriority(prioritySelect.value)"
                >
                  <option value="low">Baja</option>
                  <option value="medium">Media</option>
                  <option value="high">Alta</option>
                  <option value="urgent">Urgente</option>
                </select>
              </div>
              
              <div class="pt-4 border-t border-gray-200 dark:border-gray-700">
                <button 
                  (click)="deleteTask()"
                  class="w-full flex items-center gap-2 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 rounded-md text-sm font-medium transition-colors"
                >
                  <mat-icon class="text-[18px] w-[18px] h-[18px]">delete</mat-icon>
                  Eliminar Tarea
                </button>
              </div>

            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class TaskDetailsComponent {
  private boardService = inject(BoardService);
  
  // Obtenemos la tarea seleccionada directamente del store
  task = this.boardService.selectedTask;
  isAddingSubtask = signal(false);

  closeModal() {
    this.boardService.selectTask(null);
  }

  updateTitle(newTitle: string) {
    const currentTask = this.task();
    if (currentTask && newTitle.trim() && newTitle !== currentTask.title) {
      this.boardService.updateTask(currentTask.id, { title: newTitle.trim() });
    }
  }

  updateDescription(newDescription: string) {
    const currentTask = this.task();
    if (currentTask && newDescription !== currentTask.description) {
      this.boardService.updateTask(currentTask.id, { description: newDescription });
    }
  }

  updatePriority(newPriority: string) {
    const currentTask = this.task();
    if (currentTask && newPriority !== currentTask.priority) {
      this.boardService.updateTask(currentTask.id, { priority: newPriority as 'low' | 'medium' | 'high' | 'urgent' });
    }
  }

  toggleCompleted() {
    const currentTask = this.task();
    if (currentTask) {
      this.boardService.updateTask(currentTask.id, { completed: !currentTask.completed });
    }
  }

  deleteTask() {
    const currentTask = this.task();
    if (currentTask) {
      this.boardService.deleteTask(currentTask.id);
      this.closeModal();
    }
  }

  updateDueDate(newDateStr: string) {
    const currentTask = this.task();
    if (currentTask) {
      const newDate = newDateStr ? new Date(newDateStr + 'T12:00:00') : null;
      this.boardService.updateTask(currentTask.id, { dueDate: newDate as Date });
    }
  }

  formatDate(date: Date | { toDate: () => Date } | string | null | undefined): string {
    if (!date) return '';
    
    let d: Date;
    if (date instanceof Date) {
      d = date;
    } else if (date && typeof date === 'object' && 'toDate' in date && typeof date.toDate === 'function') {
      d = date.toDate();
    } else {
      d = new Date(date as string);
    }
    
    return d.toISOString().split('T')[0];
  }

  getListName(listId: string): string {
    const lists = this.boardService.lists();
    const list = lists.find(l => l.id === listId);
    return list ? list.title : 'Desconocida';
  }

  getSubtasksProgress(): number {
    const currentTask = this.task();
    if (!currentTask || !currentTask.subtasks || currentTask.subtasks.length === 0) return 0;
    const completed = currentTask.subtasks.filter(st => st.completed).length;
    return Math.round((completed / currentTask.subtasks.length) * 100);
  }

  addSubtask(title: string) {
    const currentTask = this.task();
    if (!currentTask || !title.trim()) return;
    
    const newSubtask: Subtask = {
      id: Math.random().toString(36).substring(2, 9),
      title: title.trim(),
      completed: false
    };
    
    const subtasks = [...(currentTask.subtasks || []), newSubtask];
    this.boardService.updateTask(currentTask.id, { subtasks });
    this.isAddingSubtask.set(false);
  }

  toggleSubtask(subtaskId: string) {
    const currentTask = this.task();
    if (!currentTask || !currentTask.subtasks) return;
    
    const subtasks = currentTask.subtasks.map(st => 
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    this.boardService.updateTask(currentTask.id, { subtasks });
  }

  deleteSubtask(subtaskId: string) {
    const currentTask = this.task();
    if (!currentTask || !currentTask.subtasks) return;
    
    const subtasks = currentTask.subtasks.filter(st => st.id !== subtaskId);
    this.boardService.updateTask(currentTask.id, { subtasks });
  }
}

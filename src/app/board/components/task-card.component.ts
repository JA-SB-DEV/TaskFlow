import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Task } from '../../core/models/domain.models';
import { NgClass, DatePipe } from '@angular/common';
import { BoardService } from '../../core/services/board.service';

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [MatIconModule, NgClass, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div 
      role="button"
      tabindex="0"
      (click)="openDetails()"
      (keydown.enter)="openDetails()"
      (keydown.space)="openDetails()"
      class="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-500 transition-all cursor-grab active:cursor-grabbing group outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <!-- Etiquetas -->
      @if (task().labels.length > 0) {
        <div class="flex flex-wrap gap-1 mb-2">
          @for (label of task().labels; track label.id) {
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full" [ngClass]="label.colorClass">
              {{ label.name }}
            </span>
          }
        </div>
      }

      <!-- Título -->
      <h4 class="text-sm font-medium text-gray-800 dark:text-gray-100 leading-snug mb-2 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">
        {{ task().title }}
      </h4>

      <!-- Iconos inferiores (Prioridad, Asignado, etc.) -->
      <div class="flex items-center justify-between mt-3">
        <div class="flex items-center gap-3 text-gray-400 dark:text-gray-500">
          <!-- Icono de descripción -->
          @if (task().description) {
            <mat-icon class="text-[16px] w-4 h-4">subject</mat-icon>
          }
          
          <!-- Icono de prioridad -->
          <mat-icon class="text-[16px] w-4 h-4" [ngClass]="getPriorityColor(task().priority)">
            {{ getPriorityIcon(task().priority) }}
          </mat-icon>

          <!-- Fecha de vencimiento -->
          @if (task().dueDate) {
            <div class="flex items-center gap-1 text-[11px] font-medium" [ngClass]="getDueDateStatusClass(task().dueDate)">
              <mat-icon class="text-[14px] w-3.5 h-3.5">schedule</mat-icon>
              <span>{{ task().dueDate | date:'d MMM' }}</span>
            </div>
          }

          <!-- Subtareas -->
          @if (task().subtasks && task().subtasks!.length > 0) {
            <div class="flex items-center gap-1 text-[11px] font-medium text-gray-500 dark:text-gray-400" [class.text-green-600]="getCompletedSubtasksCount() === task().subtasks!.length" [class.dark:text-green-400]="getCompletedSubtasksCount() === task().subtasks!.length">
              <mat-icon class="text-[14px] w-3.5 h-3.5">check_box</mat-icon>
              <span>{{ getCompletedSubtasksCount() }}/{{ task().subtasks!.length }}</span>
            </div>
          }
        </div>

        <!-- Avatar del asignado (Simulado) -->
        <div class="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 border border-white dark:border-gray-800 shadow-sm flex items-center justify-center overflow-hidden">
          <img [src]="'https://api.dicebear.com/7.x/avataaars/svg?seed=' + (task().assigneeId || task().reporterId)" alt="Assignee" class="w-full h-full object-cover" referrerpolicy="no-referrer" />
        </div>
      </div>
    </div>
  `
})
export class TaskCardComponent {
  task = input.required<Task>();
  private boardService = inject(BoardService);

  openDetails() {
    this.boardService.selectTask(this.task().id);
  }

  getPriorityIcon(priority: string): string {
    switch (priority) {
      case 'urgent': return 'warning';
      case 'high': return 'keyboard_double_arrow_up';
      case 'medium': return 'keyboard_arrow_up';
      case 'low': return 'keyboard_arrow_down';
      default: return 'remove';
    }
  }

  getPriorityColor(priority: string): string {
    switch (priority) {
      case 'urgent': return 'text-red-500';
      case 'high': return 'text-orange-500';
      case 'medium': return 'text-yellow-500';
      case 'low': return 'text-blue-500';
      default: return 'text-gray-400';
    }
  }

  getDueDateStatusClass(dueDate: Date | { toDate: () => Date } | string | null | undefined): string {
    if (!dueDate) return 'text-gray-400';
    
    // Convertir a Date si es un Timestamp de Firebase o string
    let date: Date;
    if (dueDate instanceof Date) {
      date = dueDate;
    } else if (dueDate && typeof dueDate === 'object' && 'toDate' in dueDate && typeof dueDate.toDate === 'function') {
      date = dueDate.toDate();
    } else {
      date = new Date(dueDate as string);
    }

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    if (targetDate < now) {
      return 'text-red-600 dark:text-red-400'; // Vencido
    } else if (targetDate.getTime() === now.getTime()) {
      return 'text-orange-600 dark:text-orange-400'; // Vence hoy
    }
    
    return 'text-gray-500 dark:text-gray-400';
  }

  getCompletedSubtasksCount(): number {
    const subtasks = this.task().subtasks;
    if (!subtasks) return 0;
    return subtasks.filter(st => st.completed).length;
  }
}

import { ChangeDetectionStrategy, Component, inject, signal, ElementRef, HostListener } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe, NgClass } from '@angular/common';
import { NotificationService } from '../core/services/notification.service';

@Component({
  selector: 'app-notifications-popover',
  standalone: true,
  imports: [MatIconModule, DatePipe, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative">
      <button 
        (click)="togglePopover()"
        class="relative w-8 h-8 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        title="Notificaciones"
      >
        <mat-icon class="text-xl">notifications</mat-icon>
        @if (notificationService.unreadCount() > 0) {
          <span class="absolute top-0 right-0 -mt-1 -mr-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            {{ notificationService.unreadCount() > 9 ? '9+' : notificationService.unreadCount() }}
          </span>
        }
      </button>

      @if (isOpen()) {
        <div class="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 z-50 overflow-hidden animate-fade-in">
          <div class="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h3 class="font-semibold text-gray-900 dark:text-white">Notificaciones</h3>
            @if (notificationService.unreadCount() > 0) {
              <button 
                (click)="markAllAsRead()"
                class="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-medium"
              >
                Marcar todas leídas
              </button>
            }
          </div>

          <div class="max-h-96 overflow-y-auto">
            @if (notificationService.notifications().length === 0) {
              <div class="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                <mat-icon class="text-4xl mb-2 opacity-50">notifications_none</mat-icon>
                <p class="text-sm">No tienes notificaciones</p>
              </div>
            } @else {
              <ul class="divide-y divide-gray-100 dark:divide-gray-700">
                @for (notif of notificationService.notifications(); track notif.id) {
                  <li 
                    class="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors relative group"
                    [ngClass]="{'bg-indigo-50/50 dark:bg-indigo-900/10': !notif.read}"
                  >
                    <div class="flex gap-3">
                      <div class="shrink-0 mt-0.5">
                        <div class="w-8 h-8 rounded-full flex items-center justify-center"
                             [ngClass]="getIconBgColor(notif.type)">
                          <mat-icon class="text-white text-sm" style="width: 16px; height: 16px; font-size: 16px;">
                            {{ getIcon(notif.type) }}
                          </mat-icon>
                        </div>
                      </div>
                      <div class="flex-1 min-w-0">
                        <p class="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {{ notif.title }}
                        </p>
                        <p class="text-sm text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                          {{ notif.message }}
                        </p>
                        <p class="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          {{ notif.createdAt | date:'short' }}
                        </p>
                      </div>
                      <div class="shrink-0 flex flex-col items-end gap-2">
                        @if (!notif.read) {
                          <div class="w-2 h-2 bg-indigo-600 rounded-full"></div>
                        }
                        <button 
                          (click)="deleteNotification(notif.id, $event)"
                          class="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Eliminar"
                        >
                          <mat-icon class="text-sm" style="width: 16px; height: 16px; font-size: 16px;">close</mat-icon>
                        </button>
                      </div>
                    </div>
                    
                    <!-- Overlay to mark as read when clicked -->
                    @if (!notif.read) {
                      <button 
                        class="absolute inset-0 w-full h-full cursor-pointer bg-transparent border-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500" 
                        (click)="markAsRead(notif.id)"
                        aria-label="Marcar como leída"
                      ></button>
                    }
                  </li>
                }
              </ul>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class NotificationsPopoverComponent {
  notificationService = inject(NotificationService);
  private elementRef = inject(ElementRef);
  
  isOpen = signal(false);

  togglePopover() {
    this.isOpen.update(v => !v);
  }

  markAsRead(id: string) {
    this.notificationService.markAsRead(id);
  }

  markAllAsRead() {
    this.notificationService.markAllAsRead();
  }

  deleteNotification(id: string, event: Event) {
    event.stopPropagation();
    this.notificationService.deleteNotification(id);
  }

  getIcon(type: string): string {
    switch (type) {
      case 'invitation': return 'person_add';
      case 'mention': return 'alternate_email';
      case 'task_assigned': return 'assignment_ind';
      case 'system': return 'info';
      default: return 'notifications';
    }
  }

  getIconBgColor(type: string): string {
    switch (type) {
      case 'invitation': return 'bg-blue-500';
      case 'mention': return 'bg-purple-500';
      case 'task_assigned': return 'bg-emerald-500';
      case 'system': return 'bg-gray-500';
      default: return 'bg-indigo-500';
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.isOpen() && !this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }
}

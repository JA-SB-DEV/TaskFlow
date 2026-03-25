import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { BoardService } from '../core/services/board.service';
import { ProjectService } from '../core/services/project.service';
import { ProjectInvitation } from '../core/models/domain.models';

@Component({
  selector: 'app-invitations-modal',
  standalone: true,
  imports: [MatIconModule, CommonModule],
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
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
            <mat-icon class="text-indigo-600 dark:text-indigo-400">mail</mat-icon>
            Invitaciones Pendientes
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
          @if (boardService.myPendingInvitations().length === 0 && projectService.invitations().length === 0) {
            <div class="text-center py-8">
              <div class="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <mat-icon class="text-gray-400 dark:text-gray-500 text-3xl w-8 h-8">inbox</mat-icon>
              </div>
              <h3 class="text-sm font-medium text-gray-900 dark:text-white mb-1">No tienes invitaciones</h3>
              <p class="text-sm text-gray-500 dark:text-gray-400">Cuando alguien te invite a un proyecto o tablero, aparecerá aquí.</p>
            </div>
          } @else {
            <div class="space-y-4">
              <!-- Project Invitations -->
              @for (invitation of projectService.invitations(); track invitation.id) {
                <div class="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-4 border border-indigo-100 dark:border-indigo-800">
                  <div class="flex items-start justify-between mb-3">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span class="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-indigo-600 text-white rounded">Proyecto</span>
                        <h4 class="text-sm font-semibold text-gray-900 dark:text-white">{{ invitation.projectName }}</h4>
                      </div>
                      <p class="text-xs text-gray-500 dark:text-gray-400">
                        <span class="font-medium text-gray-700 dark:text-gray-300">{{ invitation.inviterName }}</span> te ha invitado como 
                        <span class="font-medium text-indigo-600 dark:text-indigo-400">
                          {{ invitation.role === 'admin' ? 'Administrador' : 'Miembro' }}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div class="flex gap-2">
                    <button 
                      (click)="acceptProject(invitation)"
                      class="flex-1 px-3 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                      Aceptar
                    </button>
                    <button 
                      (click)="rejectProject(invitation.id)"
                      class="flex-1 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              }

              <!-- Board Invitations -->
              @for (invitation of boardService.myPendingInvitations(); track invitation.id) {
                <div class="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-100 dark:border-gray-700">
                  <div class="flex items-start justify-between mb-3">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span class="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-emerald-600 text-white rounded">Tablero</span>
                        <h4 class="text-sm font-semibold text-gray-900 dark:text-white">{{ invitation.boardName }}</h4>
                      </div>
                      <p class="text-xs text-gray-500 dark:text-gray-400">
                        <span class="font-medium text-gray-700 dark:text-gray-300">{{ invitation.inviterName }}</span> te ha invitado como 
                        <span class="font-medium text-indigo-600 dark:text-indigo-400">
                          {{ invitation.role === 'admin' ? 'Administrador' : (invitation.role === 'editor' ? 'Editor' : 'Lector') }}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div class="flex gap-2">
                    <button 
                      (click)="acceptBoard(invitation.id)"
                      class="flex-1 px-3 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                      Aceptar
                    </button>
                    <button 
                      (click)="rejectBoard(invitation.id)"
                      class="flex-1 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `
})
export class InvitationsModalComponent {
  boardService = inject(BoardService);
  projectService = inject(ProjectService);
  closeModal = output<void>();

  acceptBoard(id: string) {
    this.boardService.acceptInvitation(id);
    this.checkClose();
  }

  rejectBoard(id: string) {
    this.boardService.rejectInvitation(id);
    this.checkClose();
  }

  acceptProject(invitation: ProjectInvitation) {
    this.projectService.acceptInvitation(invitation);
    this.checkClose();
  }

  rejectProject(id: string) {
    this.projectService.rejectInvitation(id);
    this.checkClose();
  }

  private checkClose() {
    // We don't necessarily want to close it automatically if there are more invitations
    // but the original code did it if it was the last one.
    if (this.boardService.myPendingInvitations().length === 0 && this.projectService.invitations().length === 0) {
      this.closeModal.emit();
    }
  }
}

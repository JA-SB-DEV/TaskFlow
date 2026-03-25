import { Component, inject, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ProjectService } from '../../core/services/project.service';
import { AuthService } from '../../core/auth.service';
import { Project } from '../../core/models/domain.models';

@Component({
  selector: 'app-project-members-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between shrink-0">
          <h2 class="text-xl font-semibold text-gray-800 dark:text-white flex items-center gap-2">
            <mat-icon class="text-indigo-500">group</mat-icon>
            Miembros del Proyecto
          </h2>
          <button 
            (click)="closeModal.emit()"
            class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <div class="p-6 overflow-y-auto flex-1">
          <!-- Invitar -->
          @if (canEdit()) {
            <div class="mb-6">
              <h3 class="text-sm font-medium text-gray-900 dark:text-white mb-3">Invitar Miembro</h3>
              <div class="flex gap-2">
                <input 
                  type="email" 
                  [(ngModel)]="inviteEmail"
                  placeholder="Correo electrónico"
                  class="flex-1 px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                  (keyup.enter)="inviteMember()"
                />
                <button 
                  (click)="inviteMember()"
                  [disabled]="!inviteEmail().trim() || isInviting()"
                  class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  @if (isInviting()) {
                    <mat-icon class="animate-spin text-[18px] w-[18px] h-[18px]">refresh</mat-icon>
                  } @else {
                    <mat-icon class="text-[18px] w-[18px] h-[18px]">send</mat-icon>
                  }
                  Invitar
                </button>
              </div>
              @if (inviteSuccess()) {
                <p class="text-xs text-emerald-600 dark:text-emerald-400 mt-2">Invitación enviada correctamente.</p>
              }
            </div>
          }

          <!-- Lista de Miembros -->
          <div>
            <h3 class="text-sm font-medium text-gray-900 dark:text-white mb-3">Miembros Actuales</h3>
            <div class="space-y-3">
              @for (member of project().members; track member.userId) {
                <div class="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-100 dark:border-gray-700">
                  <div class="flex items-center gap-3">
                    <img [src]="'https://api.dicebear.com/7.x/avataaars/svg?seed=' + member.email" alt="Avatar" class="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700" />
                    <div>
                      <p class="text-sm font-medium text-gray-900 dark:text-white">{{ member.name || member.email }}</p>
                      <p class="text-xs text-gray-500 dark:text-gray-400">{{ member.email }}</p>
                    </div>
                  </div>
                  <div class="flex items-center gap-3">
                    <span class="text-xs font-medium px-2 py-1 rounded-md"
                      [ngClass]="member.role === 'admin' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'"
                    >
                      {{ member.role === 'admin' ? 'Admin' : 'Miembro' }}
                    </span>
                    @if (canEdit() && member.userId !== project().ownerId) {
                      <button 
                        (click)="removeMember(member.userId)"
                        class="text-red-500 hover:text-red-700 dark:hover:text-red-400 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        title="Eliminar miembro"
                      >
                        <mat-icon class="text-[18px] w-[18px] h-[18px]">person_remove</mat-icon>
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ProjectMembersModalComponent {
  projectService = inject(ProjectService);
  authService = inject(AuthService);
  
  closeModal = output<void>();
  project = input.required<Project>();

  inviteEmail = signal('');
  isInviting = signal(false);
  inviteSuccess = signal(false);

  canEdit = computed(() => {
    const user = this.authService.currentUser();
    const p = this.project();
    if (!user || !p) return false;
    
    if (p.ownerId === user.id) return true;
    
    const member = p.members?.find(m => m.userId === user.id);
    return member?.role === 'admin';
  });

  async inviteMember() {
    if (!this.canEdit()) return;
    
    const email = this.inviteEmail().trim();
    if (!email || this.isInviting()) return;

    this.isInviting.set(true);
    this.inviteSuccess.set(false);
    try {
      await this.projectService.inviteMember(this.project().id, email);
      this.inviteEmail.set('');
      this.inviteSuccess.set(true);
      setTimeout(() => this.inviteSuccess.set(false), 3000);
    } catch (error) {
      console.error('Error inviting member', error);
    } finally {
      this.isInviting.set(false);
    }
  }

  async removeMember(memberId: string) {
    if (!this.canEdit()) return;
    
    if (confirm('¿Estás seguro de que deseas eliminar a este miembro del proyecto?')) {
      try {
        await this.projectService.removeMember(this.project().id, memberId);
      } catch (error) {
        console.error('Error removing member', error);
      }
    }
  }
}

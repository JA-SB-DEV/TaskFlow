import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { BoardService } from '../../core/services/board.service';
import { Board } from '../../core/models/domain.models';

@Component({
  selector: 'app-share-board-modal',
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
        class="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden outline-none transition-colors duration-200 max-h-[90vh]"
        (click)="$event.stopPropagation()"
        (keydown.escape)="closeModal.emit()"
      >
        <!-- Header -->
        <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between shrink-0">
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white">Compartir Tablero</h2>
          <button 
            (click)="closeModal.emit()"
            class="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-6 overflow-y-auto flex-1 space-y-6">
          
          <!-- Invite Form -->
          <div>
            <label for="inviteEmail" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Invitar por correo electrónico</label>
            <div class="flex gap-2">
              <input 
                id="inviteEmail"
                type="email" 
                [ngModel]="inviteEmail()"
                (ngModelChange)="inviteEmail.set($event)"
                class="block w-full px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
                placeholder="ejemplo@correo.com"
                (keydown.enter)="inviteMember()"
              >
              <select 
                [ngModel]="inviteRole()"
                (ngModelChange)="inviteRole.set($event)"
                class="block w-32 px-3 py-2 bg-white dark:bg-gray-900/50 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg focus:ring-indigo-500 dark:focus:ring-indigo-400 focus:border-indigo-500 dark:focus:border-indigo-400 sm:text-sm outline-none transition-colors"
                aria-label="Rol del invitado"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Lector</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button 
              (click)="inviteMember()"
              [disabled]="!isValidEmail(inviteEmail())"
              class="mt-3 w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Enviar invitación
            </button>
          </div>

          <!-- Members List -->
          <div>
            <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Miembros del tablero</h3>
            <div class="space-y-3">
              @for (member of board().members; track member.userId) {
                <div class="flex items-center justify-between group">
                  <div class="flex items-center gap-3">
                    <img 
                      [src]="member.avatarUrl || 'https://ui-avatars.com/api/?name=' + member.name" 
                      [alt]="member.name"
                      class="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700"
                      referrerpolicy="no-referrer"
                    >
                    <div>
                      <p class="text-sm font-medium text-gray-900 dark:text-white">{{ member.name }}</p>
                      <p class="text-xs text-gray-500 dark:text-gray-400">{{ member.email }}</p>
                    </div>
                  </div>
                  
                  <div class="flex items-center gap-2">
                    <select 
                      [ngModel]="member.role"
                      (ngModelChange)="updateRole(member.userId, $event)"
                      class="text-xs bg-transparent border-none text-gray-600 dark:text-gray-400 focus:ring-0 cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors"
                      [disabled]="member.userId === 'user-1'"
                      aria-label="Cambiar rol"
                    >
                      <option value="admin">Admin</option>
                      <option value="editor">Editor</option>
                      <option value="viewer">Lector</option>
                    </select>

                    @if (member.userId !== 'user-1') {
                      <button 
                        (click)="removeMember(member.userId)"
                        class="w-6 h-6 rounded flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors opacity-0 group-hover:opacity-100"
                        title="Eliminar miembro"
                      >
                        <mat-icon class="text-[16px] w-[16px] h-[16px]">close</mat-icon>
                      </button>
                    } @else {
                      <div class="w-6 h-6"></div> <!-- Spacer for alignment -->
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Copy Link -->
          <div class="pt-4 border-t border-gray-100 dark:border-gray-700">
            <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Enlace del tablero</h3>
            <div class="flex gap-2">
              <input 
                type="text" 
                readonly
                [value]="boardLink"
                class="block w-full px-3 py-2 bg-gray-50 dark:bg-gray-900/30 border border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 rounded-lg sm:text-sm outline-none"
              >
              <button 
                (click)="copyLink()"
                class="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 shrink-0"
              >
                <mat-icon class="text-[18px] w-[18px] h-[18px]">{{ linkCopied() ? 'check' : 'content_copy' }}</mat-icon>
                {{ linkCopied() ? 'Copiado' : 'Copiar' }}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  `
})
export class ShareBoardModalComponent {
  board = input.required<Board>();
  boardService = inject(BoardService);
  closeModal = output<void>();

  inviteEmail = signal('');
  inviteRole = signal<'admin' | 'editor' | 'viewer'>('editor');
  linkCopied = signal(false);

  get boardLink(): string {
    return `${window.location.origin}/board/${this.board().id}`;
  }

  isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  inviteMember() {
    const email = this.inviteEmail().trim();
    if (this.isValidEmail(email)) {
      this.boardService.sendInvitation(this.board().id, email, this.inviteRole());
      this.inviteEmail.set(''); // Reset form
    }
  }

  updateRole(userId: string, newRole: 'admin' | 'editor' | 'viewer') {
    this.boardService.updateMemberRole(this.board().id, userId, newRole);
  }

  removeMember(userId: string) {
    if (confirm('¿Estás seguro de que deseas eliminar a este miembro del tablero?')) {
      this.boardService.removeMember(this.board().id, userId);
    }
  }

  copyLink() {
    navigator.clipboard.writeText(this.boardLink).then(() => {
      this.linkCopied.set(true);
      setTimeout(() => this.linkCopied.set(false), 2000);
    });
  }
}

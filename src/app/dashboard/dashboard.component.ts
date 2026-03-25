import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { NgClass, DatePipe } from '@angular/common';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/services/theme.service';
import { BoardService } from '../core/services/board.service';
import { ProjectService } from '../core/services/project.service';
import { ProjectDetailComponent } from '../project/project-detail.component';
import { FormsModule } from '@angular/forms';
import { ProfileModalComponent } from './components/profile-modal.component';
import { NewBoardModalComponent } from '../board/components/new-board-modal.component';
import { InvitationsModalComponent } from '../layout/invitations-modal.component';
import { NotificationsPopoverComponent } from '../layout/notifications-popover.component';
import { ProjectListComponent } from '../project/project-list.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    MatIconModule, 
    NgClass, 
    DatePipe,
    ProfileModalComponent, 
    NewBoardModalComponent, 
    InvitationsModalComponent, 
    NotificationsPopoverComponent, 
    ProjectListComponent,
    ProjectDetailComponent,
    FormsModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col animate-fade-in relative transition-colors duration-200">
      <!-- Topbar -->
      <header class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 h-14 flex items-center justify-between px-4 shrink-0 transition-colors duration-200">
        <div class="flex items-center gap-4">
          <div class="w-8 h-8 bg-indigo-600 dark:bg-indigo-500 rounded-md flex items-center justify-center shadow-sm">
            <mat-icon class="text-white text-sm" style="width: 18px; height: 18px; font-size: 18px;">view_kanban</mat-icon>
          </div>
          <h1 
            class="font-semibold text-gray-700 dark:text-gray-100 tracking-tight cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-1" 
            (click)="projectService.setCurrentProject(null)"
            (keydown.enter)="projectService.setCurrentProject(null)"
            (keydown.space)="projectService.setCurrentProject(null)"
            tabindex="0"
            role="button"
          >
            TaskFlow
          </h1>
          
          @if (authService.currentUser()?.lastLogin) {
            <span class="hidden sm:block text-[10px] text-gray-400 dark:text-gray-500 ml-2 bg-gray-50 dark:bg-gray-900/50 px-2 py-0.5 rounded border border-gray-100 dark:border-gray-700">
              Último acceso: {{ authService.currentUser()?.lastLogin | date:'short' }}
            </span>
          }
        </div>

        <div class="flex items-center gap-4">
          <!-- Dark Mode Switch -->
          <button 
            role="switch"
            [attr.aria-checked]="themeService.isDarkMode()"
            (click)="themeService.toggle()"
            class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
            [ngClass]="themeService.isDarkMode() ? 'bg-indigo-500' : 'bg-gray-300'"
          >
            <span class="sr-only">Alternar modo oscuro</span>
            <span 
              class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow flex items-center justify-center"
              [ngClass]="themeService.isDarkMode() ? 'translate-x-6' : 'translate-x-1'"
            >
              <mat-icon class="text-[10px] w-[10px] h-[10px]" [ngClass]="themeService.isDarkMode() ? 'text-indigo-500' : 'text-amber-500'">
                {{ themeService.isDarkMode() ? 'dark_mode' : 'light_mode' }}
              </mat-icon>
            </span>
          </button>

          <div class="flex items-center gap-3">
            <button 
              (click)="isInvitationsModalOpen.set(true)"
              class="relative w-8 h-8 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Invitaciones"
            >
              <mat-icon class="text-xl">mail</mat-icon>
              @if (boardService.myPendingInvitations().length + projectService.invitations().length > 0) {
                <span class="absolute top-0 right-0 -mt-1 -mr-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {{ boardService.myPendingInvitations().length + projectService.invitations().length }}
                </span>
              }
            </button>
            <app-notifications-popover></app-notifications-popover>
          </div>
          
          <div class="h-6 w-px bg-gray-300 dark:bg-gray-600"></div>

          <div class="flex items-center gap-3">
            <button 
              (click)="isProfileModalOpen.set(true)"
              class="flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 p-1.5 rounded-lg transition-colors text-left outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <div class="flex flex-col items-end hidden sm:flex">
                <span class="text-sm font-medium text-gray-700 dark:text-gray-200 leading-none">{{ authService.currentUser()?.name }}</span>
                <span class="text-xs text-gray-500 dark:text-gray-400 mt-1">{{ authService.currentUser()?.email }}</span>
              </div>
              <img [src]="authService.currentUser()?.avatarUrl" alt="Avatar" class="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 border border-gray-300 dark:border-gray-600" />
            </button>
            
            <button 
              (click)="boardService.cleanup(); projectService.cleanup(); authService.logout()"
              class="ml-2 text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/30 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
            >
              <mat-icon class="text-sm" style="width: 16px; height: 16px; font-size: 16px;">logout</mat-icon>
              Salir
            </button>
          </div>
        </div>
      </header>

      <!-- Main Layout -->
      <div class="flex flex-1 overflow-hidden">
        <!-- Sidebar -->
        <aside class="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 hidden md:flex flex-col shrink-0 transition-colors duration-200">
          <div class="p-4 flex-1 overflow-y-auto">
            <nav class="space-y-1">
              <button 
                (click)="projectService.setCurrentProject(null)"
                class="w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-sm transition-colors text-left"
                [ngClass]="!projectService.currentProject() ? 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'"
              >
                <mat-icon class="text-[18px] w-[18px] h-[18px]">folder</mat-icon>
                <span>Proyectos</span>
              </button>

              @if (projectService.currentProject(); as currentProject) {
                <div class="ml-5 mt-1 mb-2 border-l-2 border-gray-100 dark:border-gray-700 pl-2 space-y-1">
                  <div class="flex items-center justify-between group px-2 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                    <div class="flex items-center gap-2 overflow-hidden">
                      <mat-icon class="text-[16px] w-[16px] h-[16px] text-indigo-500">folder_open</mat-icon>
                      <span class="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{{ currentProject.name }}</span>
                    </div>
                    <button 
                      (click)="isNewBoardModalOpen.set(true)"
                      class="w-5 h-5 rounded flex items-center justify-center text-gray-400 hover:text-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors opacity-0 group-hover:opacity-100"
                      title="Crear nuevo tablero"
                    >
                      <mat-icon class="text-[14px] w-[14px] h-[14px]">add</mat-icon>
                    </button>
                  </div>

                  <div class="ml-3 space-y-1 mt-1">
                    @for (board of boardService.userBoards(); track board.id) {
                      <button 
                        (click)="boardService.loadBoard(board.id)"
                        class="w-full flex items-center gap-2 px-2 py-1.5 rounded-md font-medium text-sm transition-colors text-left"
                        [ngClass]="boardService.currentBoard()?.id === board.id ? 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50'"
                      >
                        <div class="w-3 h-3 rounded-sm shrink-0" [ngClass]="board.colorClass || 'bg-indigo-600'"></div>
                        <span class="truncate text-xs">{{ board.name }}</span>
                      </button>
                    }
                    
                    @if (boardService.userBoards().length === 0) {
                      <div class="px-2 py-2">
                        <p class="text-xs text-gray-500 dark:text-gray-400 italic">Sin tableros</p>
                      </div>
                    }
                  </div>
                </div>
              }

              <button 
                (click)="isInvitationsModalOpen.set(true)"
                class="w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium text-sm transition-colors text-left text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 mb-4 mt-2"
              >
                <div class="flex items-center gap-3">
                  <mat-icon class="text-[18px] w-[18px] h-[18px]">mail</mat-icon>
                  <span>Invitaciones</span>
                </div>
                @if (boardService.myPendingInvitations().length > 0) {
                  <span class="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {{ boardService.myPendingInvitations().length }}
                  </span>
                }
              </button>
            </nav>
          </div>

          <!-- Sidebar Footer: Last Login -->
          @if (authService.currentUser()?.lastLogin) {
            <div class="p-4 border-t border-gray-200 dark:border-gray-700 mt-auto">
              <div class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <mat-icon class="text-[14px] w-[14px] h-[14px]">history</mat-icon>
                <div class="flex flex-col leading-tight">
                  <span class="font-medium text-[10px] uppercase tracking-wider">Último acceso</span>
                  <span class="text-[11px]">{{ authService.currentUser()?.lastLogin | date:'short' }}</span>
                </div>
              </div>
            </div>
          }
        </aside>

        <!-- Main Area -->
        <main class="flex-1 overflow-hidden">
          @if (projectService.currentProject()) {
            <app-project-detail />
          } @else {
            <app-project-list />
          }
        </main>
      </div>

      <!-- Profile Modal -->
      @if (isProfileModalOpen()) {
        <app-profile-modal (closeModal)="isProfileModalOpen.set(false)" />
      }

      <!-- New Board Modal -->
      @if (isNewBoardModalOpen()) {
        <app-new-board-modal [projectId]="projectService.currentProject()?.id" (closeModal)="isNewBoardModalOpen.set(false)" />
      }

      <!-- Invitations Modal -->
      @if (isInvitationsModalOpen()) {
        <app-invitations-modal (closeModal)="isInvitationsModalOpen.set(false)" />
      }
    </div>
  `
})
export class DashboardComponent {
  authService = inject(AuthService);
  themeService = inject(ThemeService);
  boardService = inject(BoardService);
  projectService = inject(ProjectService);
  private router = inject(Router);
  
  isProfileModalOpen = signal(false);
  isNewBoardModalOpen = signal(false);
  isInvitationsModalOpen = signal(false);
}

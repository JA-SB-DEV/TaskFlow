import { Injectable, signal } from '@angular/core';
import { User } from '../models/domain.models';

export const MOCK_USERS: User[] = [
  { id: 'user-1', name: 'Juan Pérez', email: 'juan@example.com', avatarUrl: 'https://ui-avatars.com/api/?name=Juan+Pérez&background=random' },
  { id: 'user-2', name: 'María García', email: 'maria@example.com', avatarUrl: 'https://ui-avatars.com/api/?name=María+García&background=random' },
  { id: 'user-3', name: 'Carlos Ruiz', email: 'carlos@example.com', avatarUrl: 'https://ui-avatars.com/api/?name=Carlos+Ruiz&background=random' }
];

@Injectable({ providedIn: 'root' })
export class AuthService {
  currentUser = signal<User>(MOCK_USERS[0]);
  allUsers = signal<User[]>(MOCK_USERS);

  switchUser(userId: string) {
    const user = this.allUsers().find(u => u.id === userId);
    if (user) {
      this.currentUser.set(user);
    }
  }
}

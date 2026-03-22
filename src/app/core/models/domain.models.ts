export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  memberIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Invitation {
  id: string;
  boardId: string;
  boardName: string;
  inviterName: string;
  inviteeEmail: string;
  role: 'admin' | 'editor' | 'viewer';
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
}

export interface BoardMember {
  userId: string;
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'viewer';
  avatarUrl?: string;
}

export interface Board {
  id: string;
  workspaceId: string;
  name: string;
  description?: string;
  colorClass?: string;
  labels: TaskLabel[]; // Etiquetas disponibles en este tablero
  members: BoardMember[]; // Miembros del tablero
  lists: List[]; // Anidado para facilitar el renderizado en la UI y el Drag & Drop
  createdAt: Date;
  updatedAt: Date;
}

export interface List {
  id: string;
  boardId: string;
  title: string;
  position: number;
  tasks: Task[]; // Anidado para facilitar el renderizado en la UI
  createdAt: Date;
  updatedAt: Date;
}

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface TaskLabel {
  id: string;
  name: string;
  colorClass: string; // Clase de Tailwind, ej: 'bg-red-100 text-red-700'
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  listId: string;
  title: string;
  description?: string;
  assigneeId?: string;
  reporterId: string;
  priority: TaskPriority;
  labels: TaskLabel[];
  subtasks?: Subtask[];
  dueDate?: Date;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

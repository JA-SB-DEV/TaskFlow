import { Injectable, computed, signal, inject, effect } from '@angular/core';
import { Board, List, Task, TaskLabel, BoardMember, Invitation } from '../models/domain.models';
import { AuthService } from './auth.service';
import { db, handleFirestoreError, OperationType } from '../../../firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  doc, 
  orderBy, 
  serverTimestamp, 
  arrayUnion, 
  arrayRemove,
  getDoc,
  writeBatch
} from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class BoardService {
  // Estado Privado (Store)
  private boardsSignal = signal<Board[]>([]);
  private boardSignal = signal<Board | null>(null);
  private listsSignal = signal<List[]>([]);
  private tasksSignal = signal<Task[]>([]);
  private isLoadingSignal = signal<boolean>(false);
  private errorSignal = signal<string | null>(null);
  private selectedTaskIdSignal = signal<string | null>(null);
  private invitationsSignal = signal<Invitation[]>([]);

  authService = inject(AuthService);

  // Selectores Públicos (Readonly)
  readonly boards = this.boardsSignal.asReadonly();
  readonly currentBoard = this.boardSignal.asReadonly();
  readonly isLoading = this.isLoadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly pendingInvitations = this.invitationsSignal.asReadonly();

  // Selectores Derivados (Computed)
  readonly lists = computed(() => {
    const lists = this.listsSignal();
    const tasks = this.tasksSignal();
    
    return lists.map(list => ({
      ...list,
      tasks: tasks.filter(t => t.listId === list.id).sort((a, b) => (a.position || 0) - (b.position || 0))
    })).sort((a, b) => a.position - b.position);
  });

  readonly boardName = computed(() => this.boardSignal()?.name ?? 'Cargando...');
  
  readonly userBoards = this.boards;

  readonly myPendingInvitations = computed(() => {
    const userEmail = this.authService.currentUser()?.email;
    if (!userEmail) return [];
    return this.invitationsSignal().filter(i => i.inviteeEmail === userEmail && i.status === 'pending');
  });

  private boardsUnsubscribe: (() => void) | null = null;
  private boardUnsubscribe: (() => void) | null = null;
  private listsUnsubscribe: (() => void) | null = null;
  private tasksUnsubscribe: (() => void) | null = null;
  private invitationsUnsubscribe: (() => void) | null = null;

  constructor() {
    // Escuchar cambios en el usuario para cargar sus tableros
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.loadUserBoards(user.id);
        this.loadUserInvitations(user.email);
      } else {
        this.cleanup();
      }
    });

    // Cargar el primer tablero disponible si no hay uno seleccionado
    effect(() => {
      const boards = this.boardsSignal();
      const currentBoard = this.boardSignal();
      if (boards.length > 0 && !currentBoard) {
        this.loadBoard(boards[0].id);
      }
    });
  }

  cleanup() {
    this.boardsUnsubscribe?.();
    this.boardUnsubscribe?.();
    this.listsUnsubscribe?.();
    this.tasksUnsubscribe?.();
    this.invitationsUnsubscribe?.();
    this.boardsSignal.set([]);
    this.boardSignal.set(null);
    this.listsSignal.set([]);
    this.tasksSignal.set([]);
    this.invitationsSignal.set([]);
  }

  private loadUserBoards(userId: string) {
    const q = query(
      collection(db, 'boards'),
      where('memberIds', 'array-contains', userId)
    );

    this.boardsUnsubscribe = onSnapshot(q, (snapshot) => {
      const boards = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Board));
      this.boardsSignal.set(boards);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'boards'));
  }

  private loadUserInvitations(email: string) {
    const q = query(
      collection(db, 'invitations'),
      where('inviteeEmail', '==', email),
      where('status', '==', 'pending')
    );

    this.invitationsUnsubscribe = onSnapshot(q, (snapshot) => {
      const invitations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Invitation));
      this.invitationsSignal.set(invitations);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'invitations'));
  }

  loadBoard(boardId: string) {
    this.isLoadingSignal.set(true);
    
    // Limpiar suscripciones anteriores
    this.boardUnsubscribe?.();
    this.listsUnsubscribe?.();
    this.tasksUnsubscribe?.();

    // Suscribirse al tablero
    this.boardUnsubscribe = onSnapshot(doc(db, 'boards', boardId), (snapshot) => {
      if (snapshot.exists()) {
        this.boardSignal.set({ id: snapshot.id, ...snapshot.data() } as Board);
      } else {
        this.boardSignal.set(null);
      }
      this.isLoadingSignal.set(false);
    }, (error) => handleFirestoreError(error, OperationType.GET, `boards/${boardId}`));

    // Suscribirse a las listas
    const listsQ = query(collection(db, `boards/${boardId}/lists`), orderBy('position'));
    this.listsUnsubscribe = onSnapshot(listsQ, (snapshot) => {
      const lists = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as List));
      this.listsSignal.set(lists);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `boards/${boardId}/lists`));

    // Suscribirse a las tareas
    const tasksQ = collection(db, `boards/${boardId}/tasks`);
    this.tasksUnsubscribe = onSnapshot(tasksQ, (snapshot) => {
      const tasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      this.tasksSignal.set(tasks);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `boards/${boardId}/tasks`));
  }

  async createBoard(data: Partial<Board>) {
    const user = this.authService.currentUser();
    if (!user) return;

    try {
      const boardData = {
        name: data.name || 'Nuevo Tablero',
        description: data.description || '',
        colorClass: data.colorClass || 'bg-indigo-600',
        workspaceId: 'default',
        memberIds: [user.id],
        members: [{
          userId: user.id,
          name: user.name,
          email: user.email,
          role: 'admin',
          avatarUrl: user.avatarUrl
        }],
        labels: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'boards'), boardData);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'boards');
      return null;
    }
  }

  async addList(title: string) {
    const board = this.boardSignal();
    if (!board) return;

    try {
      const listData = {
        boardId: board.id,
        title,
        position: this.listsSignal().length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, `boards/${board.id}/lists`), listData);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `boards/${board.id}/lists`);
    }
  }

  async addTask(listId: string, title: string, reporterId: string, dueDate?: Date) {
    const board = this.boardSignal();
    if (!board) return;

    try {
      const taskData = {
        listId,
        title,
        reporterId,
        priority: 'medium',
        labels: [],
        subtasks: [],
        dueDate: dueDate || null,
        position: this.tasksSignal().filter(t => t.listId === listId).length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, `boards/${board.id}/tasks`), taskData);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `boards/${board.id}/tasks`);
    }
  }

  async updateTask(taskId: string, updates: Partial<Task>) {
    const board = this.boardSignal();
    if (!board) return;

    try {
      await updateDoc(doc(db, `boards/${board.id}/tasks`, taskId), {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${board.id}/tasks/${taskId}`);
    }
  }

  async moveList(previousIndex: number, currentIndex: number) {
    const board = this.boardSignal();
    if (!board) return;
    
    const lists = [...this.listsSignal()];
    const [movedList] = lists.splice(previousIndex, 1);
    lists.splice(currentIndex, 0, movedList);
    
    try {
      const batch = writeBatch(db);
      lists.forEach((list, index) => {
        const listRef = doc(db, `boards/${board.id}/lists`, list.id);
        batch.update(listRef, { position: index, updatedAt: serverTimestamp() });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${board.id}/lists`);
    }
  }

  async updateBoard(boardId: string, updates: Partial<Board>) {
    try {
      await updateDoc(doc(db, 'boards', boardId), {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${boardId}`);
    }
  }

  async deleteBoard(boardId: string) {
    try {
      await deleteDoc(doc(db, 'boards', boardId));
      if (this.boardSignal()?.id === boardId) {
        this.boardSignal.set(null);
        this.listsSignal.set([]);
        this.tasksSignal.set([]);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `boards/${boardId}`);
    }
  }

  async addLabel(boardId: string, name: string, colorClass: string) {
    const board = this.boardsSignal().find(b => b.id === boardId);
    if (!board) return;
    
    try {
      const newLabel: TaskLabel = {
        id: Math.random().toString(36).substring(2, 9),
        name,
        colorClass
      };
      await updateDoc(doc(db, 'boards', boardId), {
        labels: arrayUnion(newLabel),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${boardId}`);
    }
  }

  async updateLabel(boardId: string, labelId: string, updates: Partial<TaskLabel>) {
    const board = this.boardsSignal().find(b => b.id === boardId);
    if (!board) return;
    
    try {
      const updatedLabels = board.labels.map(l => 
        l.id === labelId ? { ...l, ...updates } : l
      );
      await updateDoc(doc(db, 'boards', boardId), {
        labels: updatedLabels,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${boardId}`);
    }
  }

  async deleteLabel(boardId: string, labelId: string) {
    const board = this.boardsSignal().find(b => b.id === boardId);
    if (!board) return;
    
    try {
      const labelToRemove = board.labels.find(l => l.id === labelId);
      if (labelToRemove) {
        await updateDoc(doc(db, 'boards', boardId), {
          labels: arrayRemove(labelToRemove),
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${boardId}`);
    }
  }

  async updateMemberRole(boardId: string, userId: string, role: 'admin' | 'editor' | 'viewer') {
    const board = this.boardsSignal().find(b => b.id === boardId);
    if (!board) return;
    
    try {
      const updatedMembers = board.members.map(m => 
        m.userId === userId ? { ...m, role } : m
      );
      await updateDoc(doc(db, 'boards', boardId), {
        members: updatedMembers,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${boardId}`);
    }
  }

  async removeMember(boardId: string, userId: string) {
    const board = this.boardsSignal().find(b => b.id === boardId);
    if (!board) return;
    
    try {
      const memberToRemove = board.members.find(m => m.userId === userId);
      if (memberToRemove) {
        await updateDoc(doc(db, 'boards', boardId), {
          members: arrayRemove(memberToRemove),
          memberIds: arrayRemove(userId),
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${boardId}`);
    }
  }

  async moveTask(previousListId: string, currentListId: string, previousIndex: number, currentIndex: number, taskId: string) {
    const board = this.boardSignal();
    if (!board) return;

    try {
      const batch = writeBatch(db);
      const taskRef = doc(db, `boards/${board.id}/tasks`, taskId);

      // Si cambia de lista, actualizamos el listId
      if (previousListId !== currentListId) {
        batch.update(taskRef, { listId: currentListId, updatedAt: serverTimestamp() });
      }

      // Reordenar tareas en la lista de destino (esto es simplificado, idealmente reordenaríamos todas)
      // Para un MVP, simplemente actualizamos la tarea movida. 
      // En una implementación real, actualizaríamos las posiciones de todas las tareas afectadas.
      batch.update(taskRef, { position: currentIndex, updatedAt: serverTimestamp() });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${board.id}/tasks/${taskId}`);
    }
  }

  async sendInvitation(boardId: string, email: string, role: 'admin' | 'editor' | 'viewer') {
    const board = this.boardsSignal().find(b => b.id === boardId);
    if (!board) return;

    try {
      const invData = {
        boardId,
        boardName: board.name,
        inviterName: this.authService.currentUser()?.name || 'Alguien',
        inviteeEmail: email,
        role,
        status: 'pending',
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, 'invitations'), invData);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'invitations');
    }
  }

  async acceptInvitation(invitationId: string) {
    const user = this.authService.currentUser();
    if (!user) return;

    try {
      const invDoc = await getDoc(doc(db, 'invitations', invitationId));
      if (!invDoc.exists()) return;

      const inv = invDoc.data() as Invitation;
      const batch = writeBatch(db);

      // 1. Marcar invitación como aceptada
      batch.update(doc(db, 'invitations', invitationId), { status: 'accepted' });

      // 2. Añadir miembro al tablero
      const boardRef = doc(db, 'boards', inv.boardId);
      batch.update(boardRef, {
        memberIds: arrayUnion(user.id),
        members: arrayUnion({
          userId: user.id,
          name: user.name,
          email: user.email,
          role: inv.role,
          avatarUrl: user.avatarUrl
        }),
        updatedAt: serverTimestamp()
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `invitations/${invitationId}`);
    }
  }

  async rejectInvitation(invitationId: string) {
    try {
      await updateDoc(doc(db, 'invitations', invitationId), { status: 'rejected' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `invitations/${invitationId}`);
    }
  }

  selectTask(taskId: string | null) {
    this.selectedTaskIdSignal.set(taskId);
  }

  readonly selectedTask = computed(() => {
    const taskId = this.selectedTaskIdSignal();
    if (!taskId) return null;
    return this.tasksSignal().find(t => t.id === taskId) || null;
  });
}

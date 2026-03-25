import { Injectable, computed, signal, inject, effect } from '@angular/core';
import { Board, List, Task, TaskLabel, Invitation } from '../models/domain.models';
import { AuthService } from '../auth.service';
import { ProjectService } from './project.service';
import { db, handleFirestoreError, OperationType } from '../../../firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  orderBy, 
  serverTimestamp, 
  arrayUnion, 
  arrayRemove,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
  increment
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
  projectService = inject(ProjectService);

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
    // Escuchar cambios en el usuario y proyecto para cargar los tableros correspondientes
    effect(() => {
      const user = this.authService.currentUser();
      const project = this.projectService.currentProject();
      
      if (user) {
        if (project) {
          // Si hay un proyecto seleccionado, cargar solo sus tableros
          this.loadProjectBoards(project.id);
        } else {
          // Si no hay proyecto, cargar todos los tableros del usuario (para vista global)
          this.loadUserBoards(user.id);
        }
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

  loadProjectBoards(projectId: string) {
    this.isLoadingSignal.set(true);
    
    if (this.boardsUnsubscribe) {
      this.boardsUnsubscribe();
    }

    const q = query(
      collection(db, 'boards'),
      where('projectId', '==', projectId),
      where('memberIds', 'array-contains', this.authService.currentUser()?.id),
      orderBy('createdAt', 'desc')
    );

    this.boardsUnsubscribe = onSnapshot(q, (snapshot) => {
      const boards: Board[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        boards.push({
          id: doc.id,
          ...data,
          createdAt: data['createdAt']?.toDate() || new Date(),
          updatedAt: data['updatedAt']?.toDate() || new Date()
        } as Board);
      });
      this.boardsSignal.set(boards);
      this.isLoadingSignal.set(false);
    }, (error) => {
      this.isLoadingSignal.set(false);
      handleFirestoreError(error, OperationType.LIST, 'boards');
    });
  }

  private loadUserBoards(userId: string) {
    if (this.boardsUnsubscribe) {
      this.boardsUnsubscribe();
    }

    const q = query(
      collection(db, 'boards'),
      where('memberIds', 'array-contains', userId)
    );

    this.boardsUnsubscribe = onSnapshot(q, (snapshot) => {
      const boards = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          ...data,
          createdAt: data['createdAt']?.toDate() || new Date(),
          updatedAt: data['updatedAt']?.toDate() || new Date()
        } as Board;
      });
      this.boardsSignal.set(boards);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'boards'));
  }

  private loadUserInvitations(email: string) {
    const q = query(
      collection(db, 'invitations'),
      where('inviteeEmail', '==', email.toLowerCase()),
      where('status', '==', 'pending')
    );

    this.invitationsUnsubscribe = onSnapshot(q, (snapshot) => {
      const invitations = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          ...data,
          createdAt: data['createdAt']?.toDate() || new Date(),
          updatedAt: data['updatedAt']?.toDate() || new Date()
        } as Invitation;
      });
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
        const data = snapshot.data();
        this.boardSignal.set({ 
          id: snapshot.id, 
          ...data,
          createdAt: data['createdAt']?.toDate() || new Date(),
          updatedAt: data['updatedAt']?.toDate() || new Date()
        } as Board);
      } else {
        this.boardSignal.set(null);
      }
      this.isLoadingSignal.set(false);
    }, (error) => handleFirestoreError(error, OperationType.GET, `boards/${boardId}`));

    // Suscribirse a las listas
    const listsQ = query(collection(db, `boards/${boardId}/lists`), orderBy('position'));
    this.listsUnsubscribe = onSnapshot(listsQ, (snapshot) => {
      const lists = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          ...data,
          createdAt: data['createdAt']?.toDate() || new Date(),
          updatedAt: data['updatedAt']?.toDate() || new Date()
        } as List;
      });
      this.listsSignal.set(lists);
    }, (error) => handleFirestoreError(error, OperationType.LIST, `boards/${boardId}/lists`));

    // Suscribirse a las tareas
    const tasksQ = collection(db, `boards/${boardId}/tasks`);
    this.tasksUnsubscribe = onSnapshot(tasksQ, (snapshot) => {
      const tasks = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          ...data,
          dueDate: data['dueDate']?.toDate() || null,
          createdAt: data['createdAt']?.toDate() || new Date(),
          updatedAt: data['updatedAt']?.toDate() || new Date()
        } as Task;
      });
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
        projectId: data.projectId || 'default',
        memberIds: [user.id],
        members: [{
          userId: user.id,
          name: user.name,
          email: user.email,
          role: 'admin',
          avatarUrl: user.avatarUrl || null
        }],
        labels: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'boards'), boardData);
      
      // Crear listas por defecto
      const defaultLists = ['Por hacer', 'En progreso', 'Hecho'];
      const batch = writeBatch(db);
      
      defaultLists.forEach((title, index) => {
        const listRef = doc(collection(db, `boards/${docRef.id}/lists`));
        batch.set(listRef, {
          boardId: docRef.id,
          title,
          position: index,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      });
      
      await batch.commit();
      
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

  async updateList(listId: string, title: string) {
    const board = this.boardSignal();
    if (!board) return;

    try {
      await updateDoc(doc(db, `boards/${board.id}/lists`, listId), {
        title,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${board.id}/lists/${listId}`);
    }
  }

  async deleteList(listId: string) {
    const board = this.boardSignal();
    if (!board) return;

    try {
      const batch = writeBatch(db);
      
      // 1. Eliminar todas las tareas de esta lista
      const tasksInList = this.tasksSignal().filter(t => t.listId === listId);
      tasksInList.forEach(task => {
        batch.delete(doc(db, `boards/${board.id}/tasks`, task.id));
      });

      // 2. Eliminar la lista
      batch.delete(doc(db, `boards/${board.id}/lists`, listId));

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `boards/${board.id}/lists/${listId}`);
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
        completed: false,
        dueDate: dueDate || null,
        position: this.tasksSignal().filter(t => t.listId === listId).length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const batch = writeBatch(db);
      const taskRef = doc(collection(db, `boards/${board.id}/tasks`));
      batch.set(taskRef, taskData);

      if (board.projectId) {
        const projectRef = doc(db, 'projects', board.projectId);
        batch.update(projectRef, {
          totalTasks: increment(1),
          updatedAt: serverTimestamp()
        });
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `boards/${board.id}/tasks`);
    }
  }

  async updateTask(taskId: string, updates: Partial<Task>) {
    const board = this.boardSignal();
    if (!board) return;

    try {
      const batch = writeBatch(db);
      const taskRef = doc(db, `boards/${board.id}/tasks`, taskId);
      
      batch.update(taskRef, {
        ...updates,
        updatedAt: serverTimestamp()
      });

      if (board.projectId && updates.completed !== undefined) {
        const currentTask = this.tasksSignal().find(t => t.id === taskId);
        if (currentTask && currentTask.completed !== updates.completed) {
          const projectRef = doc(db, 'projects', board.projectId);
          batch.update(projectRef, {
            completedTasks: increment(updates.completed ? 1 : -1),
            updatedAt: serverTimestamp()
          });
        }
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `boards/${board.id}/tasks/${taskId}`);
    }
  }

  async deleteTask(taskId: string) {
    const board = this.boardSignal();
    if (!board) return;

    try {
      const batch = writeBatch(db);
      const taskRef = doc(db, `boards/${board.id}/tasks`, taskId);
      
      const currentTask = this.tasksSignal().find(t => t.id === taskId);
      
      batch.delete(taskRef);

      if (board.projectId && currentTask) {
        const projectRef = doc(db, 'projects', board.projectId);
        batch.update(projectRef, {
          totalTasks: increment(-1),
          completedTasks: currentTask.completed ? increment(-1) : increment(0),
          updatedAt: serverTimestamp()
        });
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `boards/${board.id}/tasks/${taskId}`);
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
      const batch = writeBatch(db);
      
      // 1. Eliminar todas las tareas del tablero
      const tasksSnapshot = await getDocs(collection(db, `boards/${boardId}/tasks`));
      tasksSnapshot.forEach((taskDoc) => {
        batch.delete(taskDoc.ref);
      });

      // 2. Eliminar todas las listas del tablero
      const listsSnapshot = await getDocs(collection(db, `boards/${boardId}/lists`));
      listsSnapshot.forEach((listDoc) => {
        batch.delete(listDoc.ref);
      });

      // 3. Eliminar el tablero
      batch.delete(doc(db, 'boards', boardId));

      await batch.commit();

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

      const invId = `${boardId}_${email}`;
      await setDoc(doc(db, 'invitations', invId), invData);

      // Try to find the user by email to send a notification
      import('firebase/firestore').then(async ({ query, collection, where, getDocs, addDoc }) => {
        const usersQuery = query(collection(db, 'users'), where('email', '==', email));
        const usersSnapshot = await getDocs(usersQuery);
        
        if (!usersSnapshot.empty) {
          const targetUserId = usersSnapshot.docs[0].id;
          await addDoc(collection(db, 'notifications'), {
            userId: targetUserId,
            title: 'Nueva invitación',
            message: `${invData.inviterName} te ha invitado al tablero "${board.name}".`,
            type: 'invitation',
            read: false,
            createdAt: serverTimestamp()
          });
        }
      });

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
          avatarUrl: user.avatarUrl || null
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

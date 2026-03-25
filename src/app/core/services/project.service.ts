import { Injectable, signal, inject, effect } from '@angular/core';
import { Project, ProjectStatus, ProjectInvitation, ProjectMember } from '../models/domain.models';
import { AuthService } from '../auth.service';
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
  writeBatch
} from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private projectsSignal = signal<Project[]>([]);
  private invitationsSignal = signal<ProjectInvitation[]>([]);
  private currentProjectSignal = signal<Project | null>(null);
  private isLoadingSignal = signal<boolean>(false);
  private errorSignal = signal<string | null>(null);

  authService = inject(AuthService);

  readonly projects = this.projectsSignal.asReadonly();
  readonly invitations = this.invitationsSignal.asReadonly();
  readonly currentProject = this.currentProjectSignal.asReadonly();
  readonly isLoading = this.isLoadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  private unsubscribeProjects: (() => void) | null = null;
  private unsubscribeCurrentProject: (() => void) | null = null;
  private unsubscribeInvitations: (() => void) | null = null;

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.loadUserProjects(user.id);
        this.loadUserInvitations(user.email);
      } else {
        this.cleanup();
      }
    });
  }

  private loadUserProjects(userId: string) {
    this.isLoadingSignal.set(true);
    
    if (this.unsubscribeProjects) {
      this.unsubscribeProjects();
    }

    const q = query(
      collection(db, 'projects'),
      where('memberIds', 'array-contains', userId),
      orderBy('createdAt', 'desc')
    );

    this.unsubscribeProjects = onSnapshot(q, (snapshot) => {
      const projects: Project[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        projects.push({
          id: doc.id,
          ...data,
          startDate: data['startDate']?.toDate() || new Date(),
          estimatedEndDate: data['estimatedEndDate']?.toDate() || new Date(),
          createdAt: data['createdAt']?.toDate() || new Date(),
          updatedAt: data['updatedAt']?.toDate() || new Date()
        } as Project);
      });
      this.projectsSignal.set(projects);
      this.isLoadingSignal.set(false);
    }, (error) => {
      this.isLoadingSignal.set(false);
      handleFirestoreError(error, OperationType.LIST, 'projects');
    });
  }

  private loadUserInvitations(email: string) {
    if (this.unsubscribeInvitations) {
      this.unsubscribeInvitations();
    }

    const q = query(
      collection(db, 'project_invitations'),
      where('inviteeEmail', '==', email.toLowerCase()),
      where('status', '==', 'pending')
    );

    this.unsubscribeInvitations = onSnapshot(q, (snapshot) => {
      const invitations: ProjectInvitation[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        invitations.push({
          id: doc.id,
          ...data,
          createdAt: data['createdAt']?.toDate() || new Date()
        } as ProjectInvitation);
      });
      this.invitationsSignal.set(invitations);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'project_invitations');
    });
  }

  setCurrentProject(projectId: string | null) {
    if (!projectId) {
      this.currentProjectSignal.set(null);
      if (this.unsubscribeCurrentProject) {
        this.unsubscribeCurrentProject();
        this.unsubscribeCurrentProject = null;
      }
      return;
    }

    if (this.unsubscribeCurrentProject) {
      this.unsubscribeCurrentProject();
    }

    this.unsubscribeCurrentProject = onSnapshot(doc(db, 'projects', projectId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        this.currentProjectSignal.set({
          id: docSnap.id,
          ...data,
          startDate: data['startDate']?.toDate() || new Date(),
          estimatedEndDate: data['estimatedEndDate']?.toDate() || new Date(),
          createdAt: data['createdAt']?.toDate() || new Date(),
          updatedAt: data['updatedAt']?.toDate() || new Date()
        } as Project);
      } else {
        this.currentProjectSignal.set(null);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `projects/${projectId}`);
    });
  }

  async createProject(name: string, description: string, startDate: Date, estimatedEndDate: Date) {
    const user = this.authService.currentUser();
    if (!user) return;

    try {
      this.isLoadingSignal.set(true);
      const projectData = {
        name,
        description,
        startDate,
        estimatedEndDate,
        ownerId: user.id,
        memberIds: [user.id],
        members: [{
          userId: user.id,
          email: user.email || '',
          name: user.name || '',
          role: 'admin',
          joinedAt: new Date()
        }],
        status: 'PLANIFICADO' as ProjectStatus,
        totalTasks: 0,
        completedTasks: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, 'projects'), projectData);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'projects');
    } finally {
      this.isLoadingSignal.set(false);
    }
  }

  async updateProject(projectId: string, data: Partial<Project>) {
    try {
      this.isLoadingSignal.set(true);
      const updateData = {
        ...data,
        updatedAt: serverTimestamp()
      };
      await updateDoc(doc(db, 'projects', projectId), updateData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${projectId}`);
    } finally {
      this.isLoadingSignal.set(false);
    }
  }

  async deleteProject(projectId: string) {
    try {
      this.isLoadingSignal.set(true);
      
      // 1. Get all boards for this project
      const boardsQuery = query(collection(db, 'boards'), where('projectId', '==', projectId));
      const boardsSnapshot = await getDocs(boardsQuery);
      
      const batch = writeBatch(db);
      
      // 2. Delete each board and its subcollections
      for (const boardDoc of boardsSnapshot.docs) {
        const boardId = boardDoc.id;
        
        // Delete tasks subcollection
        const tasksSnapshot = await getDocs(collection(db, `boards/${boardId}/tasks`));
        tasksSnapshot.forEach(taskDoc => batch.delete(taskDoc.ref));
        
        // Delete lists subcollection
        const listsSnapshot = await getDocs(collection(db, `boards/${boardId}/lists`));
        listsSnapshot.forEach(listDoc => batch.delete(listDoc.ref));
        
        // Delete board document
        batch.delete(boardDoc.ref);
      }
      
      // 3. Delete project document
      batch.delete(doc(db, 'projects', projectId));
      
      await batch.commit();
      
      if (this.currentProjectSignal()?.id === projectId) {
        this.currentProjectSignal.set(null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `projects/${projectId}`);
    } finally {
      this.isLoadingSignal.set(false);
    }
  }

  async cloneProject(projectId: string, newName: string) {
    const user = this.authService.currentUser();
    if (!user) return;

    try {
      this.isLoadingSignal.set(true);
      
      // 1. Get original project
      const projectDoc = await getDoc(doc(db, 'projects', projectId));
      if (!projectDoc.exists()) throw new Error('Project not found');
      
      const originalProject = projectDoc.data();
      
      // 2. Create new project
      const newProjectRef = await addDoc(collection(db, 'projects'), {
        name: newName,
        description: originalProject['description'],
        startDate: originalProject['startDate'],
        estimatedEndDate: originalProject['estimatedEndDate'],
        ownerId: user.id,
        memberIds: [user.id],
        members: [{
          userId: user.id,
          email: user.email || '',
          name: user.name || '',
          role: 'admin',
          joinedAt: new Date()
        }],
        status: 'PLANIFICADO',
        totalTasks: 0,
        completedTasks: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // 3. Clone boards and lists
      const boardsQuery = query(
        collection(db, 'boards'), 
        where('projectId', '==', projectId),
        where('memberIds', 'array-contains', user.id)
      );
      const boardsSnapshot = await getDocs(boardsQuery);
      
      const batch = writeBatch(db);
      
      for (const boardDoc of boardsSnapshot.docs) {
        const boardData = boardDoc.data();
        const newBoardRef = doc(collection(db, 'boards'));
        
        batch.set(newBoardRef, {
          ...boardData,
          projectId: newProjectRef.id,
          memberIds: [user.id],
          members: [{
            userId: user.id,
            email: user.email,
            name: user.name,
            role: 'admin',
            joinedAt: new Date()
          }],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // Clone lists for this board
        const listsQuery = query(collection(db, 'boards', boardDoc.id, 'lists'));
        const listsSnapshot = await getDocs(listsQuery);
        
        for (const listDoc of listsSnapshot.docs) {
          const listData = listDoc.data();
          const newListRef = doc(collection(db, 'boards', newBoardRef.id, 'lists'));
          batch.set(newListRef, {
            ...listData,
            boardId: newBoardRef.id,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
      }
      
      await batch.commit();
      
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'projects');
    } finally {
      this.isLoadingSignal.set(false);
    }
  }

  async inviteMember(projectId: string, email: string, role: 'admin' | 'member' = 'member') {
    const user = this.authService.currentUser();
    const project = this.currentProject();
    if (!user || !project) return;

    try {
      this.isLoadingSignal.set(true);
      await addDoc(collection(db, 'project_invitations'), {
        projectId,
        projectName: project.name,
        inviterName: user.name || user.email,
        inviteeEmail: email.toLowerCase(),
        role,
        status: 'pending',
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'project_invitations');
    } finally {
      this.isLoadingSignal.set(false);
    }
  }

  async removeMember(projectId: string, memberId: string) {
    const project = this.currentProject();
    if (!project) return;

    try {
      this.isLoadingSignal.set(true);
      const updatedMembers = (project.members || []).filter(m => m.userId !== memberId);
      await updateDoc(doc(db, 'projects', projectId), {
        memberIds: arrayRemove(memberId),
        members: updatedMembers,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${projectId}`);
    } finally {
      this.isLoadingSignal.set(false);
    }
  }

  async acceptInvitation(invitation: ProjectInvitation) {
    const user = this.authService.currentUser();
    if (!user) return;

    try {
      this.isLoadingSignal.set(true);
      const batch = writeBatch(db);

      // Update invitation status
      batch.update(doc(db, 'project_invitations', invitation.id), {
        status: 'accepted',
        updatedAt: serverTimestamp()
      });

      // Add user to project members
      const newMember: ProjectMember = {
        userId: user.id,
        email: user.email,
        name: user.name || user.email,
        role: invitation.role,
        joinedAt: new Date()
      };

      batch.update(doc(db, 'projects', invitation.projectId), {
        memberIds: arrayUnion(user.id),
        members: arrayUnion(newMember),
        updatedAt: serverTimestamp()
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'project_invitations');
    } finally {
      this.isLoadingSignal.set(false);
    }
  }

  async rejectInvitation(invitationId: string) {
    try {
      this.isLoadingSignal.set(true);
      await updateDoc(doc(db, 'project_invitations', invitationId), {
        status: 'rejected',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `project_invitations/${invitationId}`);
    } finally {
      this.isLoadingSignal.set(false);
    }
  }

  cleanup() {
    if (this.unsubscribeProjects) {
      this.unsubscribeProjects();
      this.unsubscribeProjects = null;
    }
    if (this.unsubscribeCurrentProject) {
      this.unsubscribeCurrentProject();
      this.unsubscribeCurrentProject = null;
    }
    if (this.unsubscribeInvitations) {
      this.unsubscribeInvitations();
      this.unsubscribeInvitations = null;
    }
    this.projectsSignal.set([]);
    this.invitationsSignal.set([]);
    this.currentProjectSignal.set(null);
  }
}

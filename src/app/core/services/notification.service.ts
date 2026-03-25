import { Injectable, computed, signal, inject, effect } from '@angular/core';
import { AppNotification } from '../models/domain.models';
import { AuthService } from '../auth.service';
import { db, handleFirestoreError, OperationType, messagingPromise } from '../../../firebase';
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
  writeBatch,
  setDoc
} from 'firebase/firestore';
import { getToken, onMessage } from 'firebase/messaging';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private authService = inject(AuthService);

  private notificationsSignal = signal<AppNotification[]>([]);
  private unsubscribe: (() => void) | null = null;

  readonly notifications = this.notificationsSignal.asReadonly();
  readonly unreadCount = computed(() => this.notificationsSignal().filter(n => !n.read).length);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.loadNotifications(user.id);
        this.requestPushPermission(user.id);
      } else {
        this.cleanup();
      }
    });

    this.listenToForegroundMessages();
  }

  private async requestPushPermission(userId: string) {
    try {
      const messaging = await messagingPromise;
      if (!messaging) return; // Not supported

      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const token = await getToken(messaging, { 
          vapidKey: 'BMC7SXCJ_1Vfvk3RvYaHxk3yAOfNhGdgqHtM5ZrucNiLBVw9P2q3pKgzlZwVDSqHcgHlRk1tVxAUiS79vz65mK4' 
        });
        
        if (token) {
          // Guardar el token en el perfil del usuario para poder enviarle notificaciones push
          await setDoc(doc(db, 'users', userId), {
            fcmTokens: {
              [token]: true
            }
          }, { merge: true });
        }
      }
    } catch (error) {
      console.error('Error al solicitar permisos de notificaciones push:', error);
    }
  }

  private async listenToForegroundMessages() {
    try {
      const messaging = await messagingPromise;
      if (!messaging) return;

      onMessage(messaging, (payload) => {
        console.log('Notificación recibida en primer plano:', payload);
        // Aquí podrías mostrar un toast o snackbar con la notificación
      });
    } catch (error) {
      console.error('Error al escuchar mensajes en primer plano:', error);
    }
  }

  private loadNotifications(userId: string) {
    if (this.unsubscribe) {
      this.unsubscribe();
    }

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    this.unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          ...data,
          createdAt: data['createdAt']?.toDate() || new Date()
        } as AppNotification;
      });
      this.notificationsSignal.set(notifs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'notifications'));
  }

  async markAsRead(notificationId: string) {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
    }
  }

  async markAllAsRead() {
    const unread = this.notificationsSignal().filter(n => !n.read);
    if (unread.length === 0) return;

    try {
      const batch = writeBatch(db);
      unread.forEach(n => {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  }

  async deleteNotification(notificationId: string) {
    try {
      await deleteDoc(doc(db, 'notifications', notificationId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notifications/${notificationId}`);
    }
  }

  async sendNotification(notification: Omit<AppNotification, 'id' | 'createdAt'>) {
    try {
      await addDoc(collection(db, 'notifications'), {
        ...notification,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notifications');
    }
  }

  cleanup() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    this.notificationsSignal.set([]);
  }
}

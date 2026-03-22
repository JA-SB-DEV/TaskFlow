import { Injectable, computed, signal, inject } from '@angular/core';
import { User } from './models/domain.models';
import { auth, db, handleFirestoreError, OperationType } from '../../firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private router = inject(Router);
  
  // Estado privado usando Signals
  private userSignal = signal<User | null>(null);
  private authReadySignal = signal<boolean>(false);

  // Estado público de solo lectura
  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthReady = this.authReadySignal.asReadonly();
  
  // Estado derivado (computed)
  readonly isAuthenticated = computed(() => this.userSignal() !== null);

  constructor() {
    // Escuchar cambios en el estado de autenticación
    onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Obtener o crear el perfil del usuario en Firestore
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data() as User;
            this.userSignal.set(userData);
          } else {
            // Crear nuevo perfil
            const newUser: User = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || 'Usuario',
              email: firebaseUser.email || '',
              avatarUrl: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
            this.userSignal.set(newUser);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        this.userSignal.set(null);
      }
      this.authReadySignal.set(true);
    });
  }

  // Login con Google
  async loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      this.router.navigate(['/dashboard']);
    } catch (error: any) {
      if (error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
        console.log('El usuario cerró o canceló la ventana de inicio de sesión.');
      } else {
        console.error('Error en login con Google:', error);
      }
    }
  }

  // Actualizar Perfil
  async updateProfile(updates: Partial<User>) {
    const user = this.userSignal();
    if (!user) return;

    try {
      const updatedUser = { ...user, ...updates };
      await setDoc(doc(db, 'users', user.id), updatedUser, { merge: true });
      this.userSignal.set(updatedUser);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}`);
    }
  }

  // Logout
  async logout() {
    try {
      this.userSignal.set(null);
      await signOut(auth);
      this.router.navigate(['/auth']);
    } catch (error) {
      console.error('Error en logout:', error);
    }
  }
}

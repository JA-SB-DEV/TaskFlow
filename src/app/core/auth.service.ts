import { Injectable, computed, signal, inject } from '@angular/core';
import { User } from './models/domain.models';
import { auth, db, handleFirestoreError, OperationType } from '../../firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile as updateAuthProfile } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Router } from '@angular/router';
import { FirebaseError } from 'firebase/app';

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
            const data = userDoc.data();
            const userData = {
              ...data,
              lastLogin: data['lastLogin']?.toDate() || null
            } as User;
            this.userSignal.set(userData);
            
            // Actualizar el último inicio de sesión cada vez que se carga la app
            const now = new Date();
            await setDoc(doc(db, 'users', firebaseUser.uid), { lastLogin: now }, { merge: true });
            
            // Actualizar el estado local con la nueva fecha
            userData.lastLogin = now;
            this.userSignal.set(userData);
          } else {
            // Crear nuevo perfil
            const now = new Date();
            const newUser: User = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || 'Usuario',
              email: firebaseUser.email || '',
              avatarUrl: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
              lastLogin: now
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
    } catch (error: unknown) {
      if (error instanceof FirebaseError) {
        if (error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
          console.log('El usuario cerró o canceló la ventana de inicio de sesión.');
        } else {
          console.error('Error en login con Google:', error);
        }
      } else {
        console.error('Error desconocido en login con Google:', error);
      }
    }
  }

  // Login con Email y Contraseña
  async loginWithEmail(email: string, password: string): Promise<void> {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      this.router.navigate(['/dashboard']);
    } catch (error: unknown) {
      console.error('Error en login con email:', error);
      throw error;
    }
  }

  // Registro con Email y Contraseña
  async registerWithEmail(email: string, password: string, name: string): Promise<void> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Actualizar el perfil en Firebase Auth
      await updateAuthProfile(userCredential.user, {
        displayName: name
      });

      // Crear el perfil en Firestore
      const newUser: User = {
        id: userCredential.user.uid,
        name: name,
        email: email,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${userCredential.user.uid}`
      };
      await setDoc(doc(db, 'users', userCredential.user.uid), newUser);
      this.userSignal.set(newUser);

      this.router.navigate(['/dashboard']);
    } catch (error: unknown) {
      console.error('Error en registro con email:', error);
      throw error;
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

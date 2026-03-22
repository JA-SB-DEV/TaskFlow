import { Injectable, signal, effect } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  isDarkMode = signal<boolean>(false);

  constructor() {
    // Inicializar desde localStorage o preferencia del sistema
    const stored = localStorage.getItem('theme');
    if (stored === 'dark') {
      this.isDarkMode.set(true);
    } else if (stored === 'light') {
      this.isDarkMode.set(false);
    } else {
      this.isDarkMode.set(window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    // Efecto para aplicar la clase 'dark' al documento
    effect(() => {
      const isDark = this.isDarkMode();
      if (isDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
    });
  }

  toggle() {
    this.isDarkMode.update(v => !v);
  }
}

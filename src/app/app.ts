import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {AuthService} from './core/auth.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (authService.isAuthReady()) {
      <router-outlet />
    } @else {
      <div class="h-screen w-screen flex items-center justify-center bg-gray-50">
        <div class="flex flex-col items-center">
          <div class="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p class="text-gray-500 font-medium">Cargando aplicación...</p>
        </div>
      </div>
    }
  `,
  styleUrl: './app.css',
})
export class App {
  authService = inject(AuthService);
}

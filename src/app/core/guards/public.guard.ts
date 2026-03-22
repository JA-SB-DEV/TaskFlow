import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';

export const publicGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return toObservable(authService.isAuthReady).pipe(
    filter(ready => ready),
    take(1),
    map(() => {
      if (!authService.isAuthenticated()) {
        return true;
      }
      return router.createUrlTree(['/dashboard']);
    })
  );
};

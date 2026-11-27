import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.loadUser().pipe(
    map((user) => user
      ? true
      : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })),
  );
};

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const roles = route.data['roles'] as string[] | undefined;
  return auth.loadUser().pipe(
    map((user) => {
      if (!user) return router.parseUrl('/login');
      return roles?.some((role) => user.roles.includes(role)) ? true : router.parseUrl('/forbidden');
    }),
  );
};

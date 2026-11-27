import { ThemeService } from '../../services/theme.service';
import { AuthService } from '../../services/auth.service';
import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-entity-menu',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './entity-menu.html',
  styleUrl: './entity-menu.css',
})
export class EntityMenu {
  protected readonly theme = inject(ThemeService);
  protected readonly auth = inject(AuthService);
  protected readonly sessionError = signal('');

  constructor() {
    this.auth.loadUser().subscribe({
      error: () => this.sessionError.set('Não foi possível verificar a sessão.'),
    });
  }
}
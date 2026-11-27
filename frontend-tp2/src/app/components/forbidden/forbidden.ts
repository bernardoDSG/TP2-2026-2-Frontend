import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  template: `
    <main class="auth-page">
      <section class="auth-card">
        <p class="eyebrow">Acesso restrito</p>
        <h1>Permissão insuficiente</h1>
        <p class="description">Sua conta não possui o perfil necessário para acessar esta funcionalidade.</p>
        <a class="primary-button" routerLink="/carros">Voltar ao catálogo</a>
      </section>
    </main>
  `,
  styles: [`
    .auth-page { display: grid; min-height: 100vh; place-items: center; padding: 24px; background: var(--surface); color: var(--text); }
    .auth-card { width: min(100%, 460px); border: 1px solid var(--border); padding: 42px; background: var(--surface-container); }
    .eyebrow { color: var(--red); font: 10px 'JetBrains Mono', monospace; text-transform: uppercase; }
    h1 { font: 700 26px 'Montserrat', sans-serif; }
    .description { color: var(--text-muted); font-size: 13px; line-height: 1.6; }
    .primary-button { display: inline-block; margin-top: 14px; padding: 13px 18px; background: var(--blue); color: var(--blue-text); font: 600 11px 'Montserrat', sans-serif; text-decoration: none; }
  `],
})
export class Forbidden {}

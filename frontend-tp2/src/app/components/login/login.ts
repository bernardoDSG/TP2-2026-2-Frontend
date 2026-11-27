import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly errorMessage = signal('');
  protected readonly isCheckingSession = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly registrationComplete = this.route.snapshot.queryParamMap.has('registered');
  private readonly returnUrl = this.safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl') ?? '/');
  protected readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    senha: ['', [Validators.required, Validators.maxLength(72)]],
  });

  constructor() {
    this.auth.loadUser().subscribe({
      next: (user) => {
        this.isCheckingSession.set(false);
        if (user) void this.router.navigateByUrl(this.returnUrl, { replaceUrl: true });
      },
      error: () => {
        this.isCheckingSession.set(false);
        this.errorMessage.set('Não foi possível verificar a sessão. Confira a conexão com a API e tente novamente.');
      },
    });
  }

  protected login(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.isSubmitting.set(true);
    this.auth.login(this.form.getRawValue()).pipe(
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: () => void this.router.navigateByUrl(this.returnUrl, { replaceUrl: true }),
      error: (error: { status?: number }) => {
        this.errorMessage.set(error.status === 401
          ? 'E-mail ou senha inválidos.'
          : error.status === 503
            ? 'O serviço de autenticação está indisponível. Tente novamente mais tarde.'
            : 'Não foi possível entrar. Confira os dados e tente novamente.');
      },
    });
  }

  private safeReturnUrl(value: string): string {
    return value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : '/';
  }
}

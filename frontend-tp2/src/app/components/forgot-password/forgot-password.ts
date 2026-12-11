import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPassword {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  protected readonly isSubmitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
  });

  protected requestReset(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage.set('');
    this.isSubmitting.set(true);
    this.auth.requestPasswordReset(this.form.controls.email.value.trim()).pipe(
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: () => this.submitted.set(true),
      error: (error: { status?: number }) => {
        this.errorMessage.set(error.status === 503
          ? 'NÃ£o foi possÃ­vel enviar o e-mail agora. Tente novamente mais tarde.'
          : 'NÃ£o foi possÃ­vel solicitar a recuperaÃ§Ã£o. Tente novamente.');
      },
    });
  }
}

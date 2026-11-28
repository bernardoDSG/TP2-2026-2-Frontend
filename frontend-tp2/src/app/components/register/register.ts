import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

const passwordsMatch: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('senha')?.value;
  const confirmation = control.get('confirmacao')?.value;
  return password === confirmation ? null : { passwordsMismatch: true };
};

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly form = this.formBuilder.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    senha: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(72)]],
    confirmacao: ['', Validators.required],
  }, { validators: passwordsMatch });

  protected register(): void {
    if (this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }
    const { nome, email, senha } = this.form.getRawValue();
    this.errorMessage.set('');
    this.isSaving.set(true);
    this.auth.register({ nome: nome.trim(), email: email.trim(), senha }).pipe(
      finalize(() => this.isSaving.set(false)),
    ).subscribe({
      next: () => void this.router.navigate(['/login'], { queryParams: { registered: '1' } }),
      error: (error: { status?: number }) => {
        this.errorMessage.set(error.status === 409
          ? 'Já existe uma conta com este e-mail.'
          : error.status === 400
            ? 'Os dados foram rejeitados pelo serviço de autenticação. Confira o nome e o e-mail.'
          : error.status === 503
            ? 'O serviço de autenticação está indisponível. Tente novamente mais tarde.'
            : 'Não foi possível concluir o cadastro. Confira os dados e tente novamente.');
      },
    });
  }
}

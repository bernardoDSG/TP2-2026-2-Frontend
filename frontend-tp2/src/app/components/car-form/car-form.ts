import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, Observable, of, switchMap } from 'rxjs';
import {
  CAMBIO_OPTIONS,
  CarroPayload,
  COMBUSTIVEL_OPTIONS,
  Opcional,
  TipoCambio,
  TipoCombustivel,
} from '../../models/car.model';
import { Categoria } from '../../models/categoria.model';
import { Color } from '../../models/color.model';
import { Marca } from '../../models/marca.model';
import { StatusUso } from '../../models/status-uso.model';
import { CarService } from '../../services/car.service';
import { OpcionalService } from '../../services/opcional.service';
import { API_BASE_URL } from '../../services/api-url';
import { EntityMenu } from '../entity-menu/entity-menu';

@Component({
  selector: 'app-car-form',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, EntityMenu],
  templateUrl: './car-form.html',
  styleUrls: ['../task-board/task-board.css', './car-form.css'],
})
export class CarForm implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(CarService);
  private readonly opcionalService = inject(OpcionalService);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly id = Number(this.route.snapshot.paramMap.get('id'));
  protected readonly isEditing = this.id > 0;
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly currentImageUrl = signal<string | null>(null);
  protected readonly imagePreviewUrl = signal<string | null>(null);
  protected readonly imageUnavailable = signal(false);
  protected readonly selectedImage = signal<File | null>(null);
  protected readonly removeCurrentImage = signal(false);
  protected readonly opcionais = signal<Opcional[]>([]);
  protected readonly selectedOpcionaisIds = signal<Set<number>>(new Set());
  protected readonly cambioOptions = CAMBIO_OPTIONS;
  protected readonly combustivelOptions = COMBUSTIVEL_OPTIONS;

  protected readonly colors = this.route.snapshot.data['colors'] as Color[];
  protected readonly marcas = this.route.snapshot.data['marcas'] as Marca[];
  protected readonly categorias = this.route.snapshot.data['categorias'] as Categoria[];
  protected readonly statuses = this.route.snapshot.data['statuses'] as StatusUso[];

  protected readonly form = this.formBuilder.group({
    nome: this.formBuilder.nonNullable.control('', [Validators.required, Validators.minLength(2)]),
    versao: this.formBuilder.nonNullable.control('', [Validators.maxLength(160)]),
    statusUsoId: this.formBuilder.nonNullable.control(1, Validators.required),
    corId: this.formBuilder.nonNullable.control(0, Validators.required),
    marcaId: this.formBuilder.nonNullable.control(0, [Validators.required, Validators.min(1)]),
    categoriaId: this.formBuilder.nonNullable.control(0, [Validators.required, Validators.min(1)]),
    preco: this.formBuilder.nonNullable.control(1, [Validators.required, Validators.min(0.01)]),
    precoAnterior: this.formBuilder.control<number | null>(null, [Validators.min(0.01)]),
    cambio: this.formBuilder.control<TipoCambio | ''>(''),
    combustivel: this.formBuilder.control<TipoCombustivel | ''>(''),
    anoFabricacao: this.formBuilder.control<number | null>(null, [Validators.min(1950), Validators.max(2100)]),
    anoModelo: this.formBuilder.control<number | null>(null, [Validators.min(1950), Validators.max(2100)]),
    quilometragem: this.formBuilder.control<number | null>(null, [Validators.min(0), Validators.max(2000000)]),
    portas: this.formBuilder.control<number | null>(4, [Validators.min(2), Validators.max(6)]),
    consumoMedioKmL: this.formBuilder.control<number | null>(null, [Validators.min(1)]),
    garantia: this.formBuilder.nonNullable.control('', [Validators.maxLength(160)]),
    descricao: this.formBuilder.nonNullable.control('', [Validators.maxLength(4000)]),
  });

  constructor() {
    this.opcionalService.getAll().subscribe({
      next: (list) => this.opcionais.set(list),
      error: () => this.opcionais.set([]),
    });

    if (this.isEditing) {
      this.service.getById(this.id).subscribe({
        next: (car) => {
          this.form.patchValue({
            nome: car.nomeCarro,
            versao: car.versao ?? '',
            statusUsoId: car.statusUsoId,
            corId: car.corId,
            marcaId: car.marcaId,
            categoriaId: car.categoriaId,
            preco: car.preco,
            precoAnterior: car.precoAnterior,
            cambio: car.cambio ?? '',
            combustivel: car.combustivel ?? '',
            anoFabricacao: car.anoFabricacao,
            anoModelo: car.anoModelo,
            quilometragem: car.quilometragem,
            portas: car.portas,
            consumoMedioKmL: car.consumoMedioKmL,
            garantia: car.garantia ?? '',
            descricao: car.descricao ?? '',
          });
          this.selectedOpcionaisIds.set(new Set((car.opcionais ?? []).map((o) => o.id)));
          this.currentImageUrl.set(car.imagemUrl);
        },
        error: () => this.errorMessage.set('Não foi possível carregar o carro.'),
      });
    }
  }

  protected colorLabel(color: Color): string {
    return `${color.nome} - ${color.tonalidade}`;
  }

  protected isOpcionalSelected(opcionalId: number): boolean {
    return this.selectedOpcionaisIds().has(opcionalId);
  }

  protected toggleOpcional(opcionalId: number): void {
    this.selectedOpcionaisIds.update((current) => {
      const next = new Set(current);
      if (next.has(opcionalId)) {
        next.delete(opcionalId);
      } else {
        next.add(opcionalId);
      }
      return next;
    });
  }

  ngOnDestroy(): void {
    const previewUrl = this.imagePreviewUrl();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }

  protected chooseImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (this.imagePreviewUrl()) URL.revokeObjectURL(this.imagePreviewUrl()!);
    this.imagePreviewUrl.set(null);
    this.selectedImage.set(null);
    this.errorMessage.set('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      this.errorMessage.set('Escolha uma imagem JPEG, PNG, GIF ou WebP.');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.errorMessage.set('A imagem deve ter no máximo 5 MB.');
      input.value = '';
      return;
    }
    this.selectedImage.set(file);
    this.imagePreviewUrl.set(URL.createObjectURL(file));
    this.removeCurrentImage.set(false);
  }

  protected markImageUnavailable(): void {
    this.imageUnavailable.set(true);
  }

  protected imageUrl(path: string | null): string | null {
    return path === null ? null : `${API_BASE_URL}${path}`;
  }

  protected toggleRemoveImage(): void {
    this.removeCurrentImage.update((remove) => !remove);
  }

  protected save(): void {
    if (this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const preco = Number(v.preco);
    const precoAnterior = v.precoAnterior != null && String(v.precoAnterior) !== '' ? Number(v.precoAnterior) : null;
    if (precoAnterior !== null && precoAnterior <= preco) {
      this.errorMessage.set('O preço anterior (de) precisa ser maior que o preço atual (por).');
      return;
    }
    const anoFabricacao = this.toOptionalInt(v.anoFabricacao);
    const anoModelo = this.toOptionalInt(v.anoModelo);
    if (anoFabricacao !== null && anoModelo !== null && anoModelo < anoFabricacao) {
      this.errorMessage.set('O ano do modelo não pode ser menor que o ano de fabricação.');
      return;
    }

    const payload: CarroPayload = {
      nome: v.nome.trim(),
      StatusUsoId: v.statusUsoId,
      corId: v.corId,
      marcaId: v.marcaId,
      categoriaId: v.categoriaId,
      preco,
      versao: v.versao.trim() || null,
      precoAnterior,
      cambio: v.cambio ? (v.cambio as TipoCambio) : null,
      combustivel: v.combustivel ? (v.combustivel as TipoCombustivel) : null,
      anoFabricacao,
      anoModelo,
      quilometragem: this.toOptionalInt(v.quilometragem),
      portas: this.toOptionalInt(v.portas),
      consumoMedioKmL: v.consumoMedioKmL != null && String(v.consumoMedioKmL) !== '' ? Number(v.consumoMedioKmL) : null,
      garantia: v.garantia.trim() || null,
      descricao: v.descricao.trim() || null,
      opcionaisIds: Array.from(this.selectedOpcionaisIds()),
    };

    this.errorMessage.set('');
    this.isSaving.set(true);
    let request$: Observable<void>;
    if (this.isEditing) {
      request$ = this.service.update(this.id, payload).pipe(switchMap(() => this.saveImage(this.id)));
    } else {
      request$ = this.service.create(payload).pipe(switchMap((car) => this.saveImage(car.id)));
    }
    request$.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: () => this.router.navigateByUrl('/carros'),
      error: (error: { status?: number }) =>
        this.errorMessage.set(
          error.status === 400
            ? 'Revise os dados preenchidos ou o formato da imagem (JPEG, PNG, GIF ou WebP até 5 MB).'
            : 'Não foi possível salvar o carro.',
        ),
    });
  }

  private toOptionalInt(value: number | null): number | null {
    if (value === null || value === undefined || String(value) === '') return null;
    const parsed = Math.trunc(Number(value));
    return Number.isNaN(parsed) ? null : parsed;
  }

  private saveImage(carId: number): Observable<void> {
    if (this.selectedImage()) return this.service.uploadImage(carId, this.selectedImage()!);
    if (this.isEditing && this.removeCurrentImage()) return this.service.deleteImage(carId);
    return of(undefined);
  }
}

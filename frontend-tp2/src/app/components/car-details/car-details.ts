import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  Carro,
  EstadoIpva,
  EstimativaCustos,
  SimulacaoFinanciamento,
} from '../../models/car.model';
import { CarService } from '../../services/car.service';
import { IpvaService } from '../../services/ipva.service';
import { API_BASE_URL } from '../../services/api-url';
import { EntityMenu } from '../entity-menu/entity-menu';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-car-details',
  imports: [CommonModule, FormsModule, RouterLink, EntityMenu],
  templateUrl: './car-details.html',
  styleUrls: ['../task-board/task-board.css', './car-details.css'],
})
export class CarDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly service = inject(CarService);
  private readonly ipvaService = inject(IpvaService);
  protected readonly auth = inject(AuthService);

  protected readonly car = signal<Carro | null>(null);
  protected readonly similares = signal<Carro[]>([]);
  protected readonly estadosIpva = signal<EstadoIpva[]>([]);
  protected readonly custos = signal<EstimativaCustos | null>(null);
  protected readonly simulacao = signal<SimulacaoFinanciamento | null>(null);

  protected readonly isLoading = signal(true);
  protected readonly isCalculatingCustos = signal(false);
  protected readonly isSimulating = signal(false);
  protected readonly imageUnavailable = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly financiamentoError = signal('');
  protected readonly custosError = signal('');

  // Controles do Simulador de Financiamento
  protected readonly sistema = signal<'PRICE' | 'SAC'>('PRICE');
  protected readonly entrada = signal<number>(0);
  protected readonly parcelas = signal<number>(48);
  protected readonly taxaMensal = signal<number>(1.49);
  protected readonly parcelasOptions = [12, 24, 36, 48, 60];
  protected readonly entradaPresets = [20, 30, 50];

  // Controles de IPVA e Custo Mensal
  protected readonly selectedEstadoId = signal<number | null>(null);
  protected readonly kmMes = signal<number>(1000);

  constructor() {
    this.ipvaService
      .getEstados()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (estados) => {
          this.estadosIpva.set(estados);
          const padrao = estados.find((e) => e.sigla === 'TO') ?? estados[0] ?? null;
          if (padrao && this.selectedEstadoId() === null) {
            this.selectedEstadoId.set(padrao.id);
            const currentCar = this.car();
            if (currentCar) {
              this.loadCustos(currentCar.id);
            }
          }
        },
        error: () => this.estadosIpva.set([]),
      });

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = Number(params.get('id'));
        if (!id || Number.isNaN(id)) {
          this.errorMessage.set('Identificador de carro inválido.');
          this.isLoading.set(false);
          return;
        }
        this.loadCar(id);
      });
  }

  private loadCar(id: number): void {
    this.isLoading.set(true);
    this.imageUnavailable.set(false);
    this.errorMessage.set('');
    this.financiamentoError.set('');
    this.custosError.set('');
    this.similares.set([]);
    this.custos.set(null);
    this.simulacao.set(null);

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    this.service
      .getById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (car) => {
          this.car.set(car);
          this.isLoading.set(false);
          const entradaInicial = Math.round(car.preco * 0.2 * 100) / 100;
          this.entrada.set(entradaInicial < car.preco ? entradaInicial : 0);
          this.loadSimilares(car.id);
          this.loadCustos(car.id);
          this.runSimulation();
        },
        error: () => {
          this.car.set(null);
          this.errorMessage.set('Não foi possível carregar os dados deste carro.');
          this.isLoading.set(false);
        },
      });
  }

  private loadSimilares(carId: number): void {
    this.service
      .getSimilares(carId, 4)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => this.similares.set(list),
        error: () => this.similares.set([]),
      });
  }

  protected loadCustos(carId?: number): void {
    const id = carId ?? this.car()?.id;
    if (!id) return;
    this.isCalculatingCustos.set(true);
    this.custosError.set('');
    this.service
      .getCustos(id, {
        estadoId: this.selectedEstadoId(),
        kmMes: this.kmMes(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.custos.set(result);
          if (this.selectedEstadoId() === null) {
            this.selectedEstadoId.set(result.estadoId);
          }
          this.isCalculatingCustos.set(false);
        },
        error: () => {
          this.custosError.set('Não foi possível calcular o IPVA e custos mensais.');
          this.isCalculatingCustos.set(false);
        },
      });
  }

  protected onEstadoChange(estadoId: number): void {
    this.selectedEstadoId.set(Number(estadoId));
    this.loadCustos();
  }

  protected onKmMesChange(km: number): void {
    const clamped = Math.max(0, Math.min(20000, Math.trunc(Number(km) || 0)));
    this.kmMes.set(clamped);
    this.loadCustos();
  }

  protected setSistema(sistema: 'PRICE' | 'SAC'): void {
    this.sistema.set(sistema);
    this.runSimulation();
  }

  protected setParcelas(parcelas: number): void {
    this.parcelas.set(parcelas);
    this.runSimulation();
  }

  protected applyEntradaPercent(percent: number): void {
    const vehicle = this.car();
    if (!vehicle) return;
    const valor = Math.round(((vehicle.preco * percent) / 100) * 100) / 100;
    this.entrada.set(valor < vehicle.preco ? valor : 0);
    this.runSimulation();
  }

  protected onEntradaInput(value: number): void {
    this.entrada.set(Number(value) || 0);
  }

  protected onTaxaInput(value: number): void {
    this.taxaMensal.set(Number(value) || 0);
  }

  protected runSimulation(): void {
    const vehicle = this.car();
    if (!vehicle) return;
    const valorEntrada = Number(this.entrada()) || 0;
    if (valorEntrada < 0 || valorEntrada >= vehicle.preco) {
      this.financiamentoError.set('A entrada deve ser menor que o valor do veículo.');
      return;
    }
    const taxa = Number(this.taxaMensal());
    if (Number.isNaN(taxa) || taxa < 0 || taxa > 15) {
      this.financiamentoError.set('Informe uma taxa mensal entre 0% e 15%.');
      return;
    }

    this.isSimulating.set(true);
    this.financiamentoError.set('');
    this.service
      .simularFinanciamento(vehicle.id, {
        entrada: valorEntrada,
        parcelas: this.parcelas(),
        taxaMensal: taxa,
        sistema: this.sistema(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.simulacao.set(result);
          this.isSimulating.set(false);
        },
        error: () => {
          this.financiamentoError.set('Não foi possível simular o financiamento com os valores informados.');
          this.isSimulating.set(false);
        },
      });
  }

  protected statusName(status: Carro['statusUso']): string {
    return status === 'SEMINOVO' ? 'Seminovo' : 'Usado';
  }

  protected discountPercent(vehicle: Carro): number | null {
    if (!vehicle.precoAnterior || vehicle.precoAnterior <= vehicle.preco) return null;
    const pct = Math.round(((vehicle.precoAnterior - vehicle.preco) / vehicle.precoAnterior) * 100);
    return pct > 0 ? pct : null;
  }

  protected formatYear(vehicle: Carro): string {
    if (vehicle.anoFabricacao && vehicle.anoModelo) {
      return `${vehicle.anoFabricacao}/${vehicle.anoModelo}`;
    }
    if (vehicle.anoModelo) return String(vehicle.anoModelo);
    if (vehicle.anoFabricacao) return String(vehicle.anoFabricacao);
    return 'Não informado';
  }

  protected formatKm(km: number | null): string {
    if (km === null || km === undefined) return 'Não informado';
    return `${km.toLocaleString('pt-BR')} km`;
  }

  protected markImageUnavailable(): void {
    this.imageUnavailable.set(true);
  }

  protected imageDownloadUrl(id: number): string {
    return this.service.imageDownloadUrl(id);
  }

  protected imageUrl(path: string | null): string | null {
    return path === null ? null : `${API_BASE_URL}${path}`;
  }
}

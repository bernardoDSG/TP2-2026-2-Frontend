import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, DestroyRef, ElementRef, OnInit, QueryList, ViewChildren, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import { Carro } from '../../models/car.model';
import { AuthService } from '../../services/auth.service';
import { API_BASE_URL } from '../../services/api-url';
import { CarService } from '../../services/car.service';

@Component({
  selector: 'app-landing-page',
  imports: [CommonModule, RouterLink],
  styleUrl: './landing-page.css',
  templateUrl: './landing-page.html',
})
export class LandingPage implements OnInit, AfterViewInit {
  @ViewChildren('storyStep', { read: ElementRef })
  private storySteps!: QueryList<ElementRef<HTMLElement>>;

  private readonly carService = inject(CarService);
  protected readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private observer?: IntersectionObserver;

  protected readonly featuredCars = signal<Carro[]>([]);
  protected readonly activeIndex = signal(0);
  protected readonly isLoading = signal(true);
  protected readonly isCheckingSession = signal(true);
  protected readonly sessionError = signal('');
  protected readonly hasLoadError = signal(false);
  private readonly unavailableImages = signal(new Set<number>());

  ngOnInit(): void {
    this.auth.loadUser().subscribe({
      next: () => this.isCheckingSession.set(false),
      error: () => {
        this.sessionError.set('Não foi possível verificar a sessão.');
        this.isCheckingSession.set(false);
      },
    });

    this.carService.getAll(0, 100).subscribe({
      next: (cars) => {
        const categories = new Set<string>();
        const representatives = cars.filter((car) => {
          const category = car.categoriaNome.trim().toLocaleLowerCase();
          if (!car.imagemUrl || categories.has(category)) return false;
          categories.add(category);
          return true;
        });
        this.featuredCars.set(representatives.slice(0, 3));
        this.isLoading.set(false);
      },
      error: () => {
        this.hasLoadError.set(true);
        this.isLoading.set(false);
      },
    });
  }

  ngAfterViewInit(): void {
    this.storySteps.changes
      .pipe(startWith(this.storySteps), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.observeStorySteps());
  }

  protected imageUrl(path: string | null): string | null {
    return path === null ? null : `${API_BASE_URL}${path}`;
  }

  protected imageAvailable(car: Carro): boolean {
    return !this.unavailableImages().has(car.id);
  }

  protected categoryDescription(categoryName: string): string {
    switch (categoryName.trim().toLocaleUpperCase()) {
      case 'HATCH':
        return 'Ágil e compacto, combina praticidade urbana com a liberdade de mudar de rota sem complicação.';
      case 'SEDAN':
        return 'Espaço e elegância em equilíbrio, com conforto para aproveitar cada trajeto.';
      case 'SUV':
        return 'Versatilidade e presença para abrir espaço a novos planos, dentro e fora da cidade.';
      default:
        return `Uma categoria para descobrir novas possibilidades ao volante de um ${categoryName}.`;
    }
  }

  protected markImageUnavailable(carId: number): void {
    this.unavailableImages.update((ids) => new Set(ids).add(carId));
  }

  private observeStorySteps(): void {
    this.observer?.disconnect();
    if (!('IntersectionObserver' in window)) return;

    this.observer = new IntersectionObserver(
      (entries) => {
        const visibleStep = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => second.intersectionRatio - first.intersectionRatio)[0];
        const index = Number(visibleStep?.target.getAttribute('data-story-index'));
        if (Number.isInteger(index)) this.activeIndex.set(index);
      },
      { rootMargin: '-18% 0px -28% 0px', threshold: [0.1, 0.35, 0.6] },
    );

    this.storySteps.forEach((step) => this.observer?.observe(step.nativeElement));
  }
}

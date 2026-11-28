import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { EntityMenu } from './entity-menu';
import { authInterceptor } from '../../services/auth.interceptor';
import { API_BASE_URL } from '../../services/auth.service';

describe('EntityMenu', () => {
  it('does not render appearance controls', async () => {
    TestBed.configureTestingModule({
      imports: [EntityMenu],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    const fixture = TestBed.createComponent(EntityMenu);
    TestBed.inject(HttpTestingController).expectOne(`${API_BASE_URL}/auth/me`).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.theme-control')).toBeNull();
    expect(host.querySelector('.theme-button')).toBeNull();
  });
});

import { Routes } from '@angular/router';
import { CarDelete } from './components/car-delete/car-delete';
import { CarDetails } from './components/car-details/car-details';
import { CarForm } from './components/car-form/car-form';
import { CarList } from './components/car-list/car-list';
import { ColorBoard } from './components/color-board/color-board';
import { ColorDelete } from './components/color-delete/color-delete';
import { ColorForm } from './components/color-form/color-form';
import { MarcaDelete } from './components/marca-delete/marca-delete';
import { MarcaForm } from './components/marca-form/marca-form';
import { MarcaList } from './components/marca-list/marca-list';
import { CategoriaDelete } from './components/categoria-delete/categoria-delete';
import { CategoriaForm } from './components/categoria-form/categoria-form';
import { CategoriaList } from './components/categoria-list/categoria-list';
import { CustomerList } from './components/customer-list/customer-list';
import { CustomerForm } from './components/customer-form/customer-form';
import { CustomerDelete } from './components/customer-delete/customer-delete';
import { AddressCatalog } from './components/address-catalog/address-catalog';
import { AddressCatalogForm } from './components/address-catalog/address-catalog-form';
import { AddressCatalogDelete } from './components/address-catalog/address-catalog-delete';
import { carsResolver } from './resolvers/cars.resolver';
import { colorsResolver } from './resolvers/colors.resolver';
import { marcasResolver } from './resolvers/marcas.resolver';
import { statusUsosResolver } from './resolvers/status-usos.resolver';
import { categoriasResolver } from './resolvers/categorias.resolver';
import { YardMap } from './components/yard-map/yard-map';
import { Login } from './components/login/login';
import { ForgotPassword } from './components/forgot-password/forgot-password';
import { Register } from './components/register/register';
import { Forbidden } from './components/forbidden/forbidden';
import { PixCheckout } from './components/pix-checkout/pix-checkout';
import { PurchaseReview } from './components/purchase-review/purchase-review';
import { MyPurchases } from './components/my-purchases/my-purchases';
import { authGuard, roleGuard } from './guards/auth.guard';
import { LandingPage } from './components/landing-page/landing-page';

const adminOnly = { canActivate: [authGuard, roleGuard], data: { roles: ['ADMIN'] } };
const customerOnly = { canActivate: [authGuard, roleGuard], data: { roles: ['CLIENTE'] } };

export const routes: Routes = [
	{ path: 'login', component: Login },
	{ path: 'esqueci-a-senha', component: ForgotPassword },
	{ path: 'cadastro', component: Register },
	{ path: 'forbidden', component: Forbidden },
	{ path: '', component: LandingPage },
	{ path: 'carros', component: CarList, resolve: { cars: carsResolver, statuses: statusUsosResolver } },
	{ path: 'carros/cadastro', component: CarForm, ...adminOnly, resolve: { colors: colorsResolver, marcas: marcasResolver, categorias: categoriasResolver, statuses: statusUsosResolver } },
	{ path: 'carros/detalhes/:id', component: CarDetails },
	{ path: 'checkout/:carroId', component: PixCheckout, canActivate: [authGuard, roleGuard], data: { roles: ['CLIENTE'] } },
	{ path: 'meus-pedidos', component: MyPurchases, ...customerOnly },
	{ path: 'compras/pendentes', component: PurchaseReview, ...adminOnly },
	{ path: 'carros/editar/:id', component: CarForm, ...adminOnly, resolve: { colors: colorsResolver, marcas: marcasResolver, categorias: categoriasResolver, statuses: statusUsosResolver } },
	{ path: 'carros/excluir/:id', component: CarDelete, ...adminOnly },
	{ path: 'clientes', component: CustomerList, ...adminOnly },
	{ path: 'clientes/cadastro', component: CustomerForm, ...adminOnly },
	{ path: 'clientes/editar/:id', component: CustomerForm, ...adminOnly },
	{ path: 'clientes/excluir/:id', component: CustomerDelete, ...adminOnly },
	{ path: 'cores', component: ColorBoard, ...adminOnly, resolve: { colors: colorsResolver } },
	{ path: 'cores/cadastro', component: ColorForm, ...adminOnly },
	{ path: 'cores/editar/:id', component: ColorForm, ...adminOnly },
	{ path: 'cores/excluir/:id', component: ColorDelete, ...adminOnly },
	{ path: 'marcas', component: MarcaList, ...adminOnly },
	{ path: 'marcas/cadastro', component: MarcaForm, ...adminOnly },
	{ path: 'marcas/editar/:id', component: MarcaForm, ...adminOnly },
	{ path: 'marcas/excluir/:id', component: MarcaDelete, ...adminOnly },
	{ path: 'categorias', component: CategoriaList, ...adminOnly },
	{ path: 'categorias/cadastro', component: CategoriaForm, ...adminOnly },
	{ path: 'categorias/editar/:id', component: CategoriaForm, ...adminOnly },
	{ path: 'categorias/excluir/:id', component: CategoriaDelete, ...adminOnly },
	{ path: 'enderecos/:kind/cadastro', component: AddressCatalogForm, ...adminOnly },
	{ path: 'enderecos/:kind/editar/:id', component: AddressCatalogForm, ...adminOnly },
	{ path: 'enderecos/:kind/excluir/:id', component: AddressCatalogDelete, ...adminOnly },
	{ path: 'enderecos/:kind', component: AddressCatalog, ...adminOnly },
	{ path: 'enderecos', redirectTo: 'enderecos/estados', pathMatch: 'full' },
	{ path: 'patio', component: YardMap, ...adminOnly },
	{ path: '**', redirectTo: 'carros' },
];

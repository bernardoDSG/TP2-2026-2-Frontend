export type TipoCambio = 'MANUAL' | 'AUTOMATICO' | 'CVT' | 'AUTOMATIZADO';

export type TipoCombustivel = 'FLEX' | 'GASOLINA' | 'ETANOL' | 'DIESEL' | 'HIBRIDO' | 'ELETRICO';

export interface Opcional {
  id: number;
  nome: string;
}

export interface EstadoIpva {
  id: number;
  nome: string;
  sigla: string;
  aliquotaIpva: number;
  anosIsencaoIpva: number;
  isentoEletrico: boolean;
  taxaLicenciamento: number;
}

export interface EstimativaCustos {
  carroId: number;
  estadoId: number;
  estadoNome: string;
  estadoSigla: string;
  baseCalculo: number;
  aliquotaIpva: number;
  isentoIpva: boolean;
  motivoIsencao: string | null;
  ipvaAnual: number;
  ipvaAVistaComDesconto: number;
  ipvaParcelado3x: number;
  ipvaParcelado10x: number;
  ipvaMensalizado: number;
  taxaLicenciamento: number;
  licenciamentoMensalizado: number;
  seguroAnualEstimado: number;
  seguroMensalEstimado: number;
  kmMes: number;
  consumoMedioKmL: number;
  precoCombustivel: number;
  combustivelMensalEstimado: number;
  custoMensalTotalEstimado: number;
}

export interface SimulacaoFinanciamento {
  carroId: number;
  sistema: 'PRICE' | 'SAC';
  valorVeiculo: number;
  valorEntrada: number;
  percentualEntrada: number;
  valorFinanciado: number;
  parcelas: number;
  taxaJurosMensal: number;
  primeiraParcela: number;
  ultimaParcela: number;
  totalParcelas: number;
  totalJuros: number;
  totalGeral: number;
}

export interface Carro {
  id: number;
  codigoVeiculo: string;
  nome: string;
  statusUso: 'SEMINOVO' | 'USADO';
  nomeCarro: string;
  statusUsoId: number;
  marcaId: number;
  marcaNome: string;
  categoriaId: number;
  categoriaNome: string;
  corId: number;
  corNome: string;
  tonalidade: string;
  imagemUrl: string | null;
  preco: number;
  statusVenda: 'DISPONIVEL' | 'RESERVADO' | 'VENDIDO';
  versao: string | null;
  precoAnterior: number | null;
  cambio: TipoCambio | null;
  cambioLabel: string | null;
  combustivel: TipoCombustivel | null;
  combustivelLabel: string | null;
  anoFabricacao: number | null;
  anoModelo: number | null;
  quilometragem: number | null;
  portas: number | null;
  consumoMedioKmL: number | null;
  garantia: string | null;
  descricao: string | null;
  opcionais: Opcional[];
}

export interface CarroPayload {
  nome: string;
  StatusUsoId: number;
  corId: number;
  marcaId: number;
  categoriaId: number;
  preco: number;
  versao?: string | null;
  precoAnterior?: number | null;
  cambio?: TipoCambio | null;
  combustivel?: TipoCombustivel | null;
  anoFabricacao?: number | null;
  anoModelo?: number | null;
  quilometragem?: number | null;
  portas?: number | null;
  consumoMedioKmL?: number | null;
  garantia?: string | null;
  descricao?: string | null;
  opcionaisIds?: number[];
}

export const CAMBIO_OPTIONS: { value: TipoCambio; label: string }[] = [
  { value: 'AUTOMATICO', label: 'Automático' },
  { value: 'CVT', label: 'CVT' },
  { value: 'MANUAL', label: 'Manual' },
  { value: 'AUTOMATIZADO', label: 'Automatizado' },
];

export const COMBUSTIVEL_OPTIONS: { value: TipoCombustivel; label: string }[] = [
  { value: 'FLEX', label: 'Flex' },
  { value: 'GASOLINA', label: 'Gasolina' },
  { value: 'ETANOL', label: 'Etanol' },
  { value: 'DIESEL', label: 'Diesel' },
  { value: 'HIBRIDO', label: 'Híbrido' },
  { value: 'ELETRICO', label: 'Elétrico' },
];

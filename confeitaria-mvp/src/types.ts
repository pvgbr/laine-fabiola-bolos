export type ProductCategory = 'Bolos de Festa' | 'Doces Finos' | 'Tortas' | 'Kits Festa';

export type Category = 'Todos' | ProductCategory;

export type Turno = 'Manhã (09h às 12h)' | 'Tarde (14h às 18h)';

export type OrderStatus = 'Recebido' | 'Em produção' | 'Pronto para retirada' | 'Entregue' | 'Cancelado';

export interface CustomizationOption {
  nome: string;
  acrescimo: number;
}

export interface Product {
  id: string;
  nome: string;
  categoria: ProductCategory;
  descricao: string;
  precoBase: number;
  imagem: string;
  personalizavel: boolean;
  destaque?: boolean;
  massas?: CustomizationOption[];
  recheios?: CustomizationOption[];
  coberturas?: CustomizationOption[];
  tamanhos?: { nome: string; fatias: string; acrescimo: number }[];
}

export interface CustomizationSelection {
  massa: CustomizationOption;
  recheio: CustomizationOption;
  cobertura: CustomizationOption;
  tamanho: { nome: string; fatias: string; acrescimo: number };
  observacao: string;
}

export interface CartItem {
  id: string;
  produto: Product;
  personalizacao?: CustomizationSelection;
  precoUnitario: number;
  quantidade: number;
}

export interface CustomerData {
  nome: string;
  telefone: string;
  email: string;
  senha?: string;
  endereco: string;
  retiradaNaLoja: boolean;
}

export interface Order {
  id: string; // Ex: #LF-2026-8492
  dataCriacao: string;
  dataEntrega: string; // YYYY-MM-DD
  turno: Turno;
  cliente: CustomerData;
  itens: CartItem[];
  valorTotal: number;
  status: OrderStatus;
  consentimentoLGPD: boolean;
}

export interface UserSession {
  id?: string;
  nome: string;
  email: string;
  telefone: string;
  endereco: string;
  role: 'cliente' | 'admin';
  autenticado: boolean;
}

export interface RegisteredAccount {
  nome: string;
  telefone: string;
  email: string;
  endereco: string;
  senha: string;
  role: 'cliente' | 'admin';
}

export interface ToastMessage {
  id: string;
  tipo: 'sucesso' | 'erro' | 'info';
  texto: string;
}

export interface AdminStats {
  totalPedidos: number;
  pedidosAtivos: number;
  faturamentoTotal: number;
  ticketMedio: number;
  porStatus: { status: OrderStatus; count: number }[];
  rankingProdutos: { nome: string; qtd: number; receita: number }[];
  databaseEngine: 'sqlite' | 'postgresql';
}

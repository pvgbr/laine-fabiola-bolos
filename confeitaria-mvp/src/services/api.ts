import {
  AdminStats,
  CartItem,
  CustomerData,
  Order,
  OrderStatus,
  Product,
  Turno,
  UserSession,
} from '../types';

const CLIENT_TOKEN_KEY = 'confeitaria_client_token_v3';
const ADMIN_TOKEN_KEY = 'confeitaria_admin_token_v3';

export function getClientToken(): string | null {
  return localStorage.getItem(CLIENT_TOKEN_KEY);
}

export function setClientToken(token: string | null): void {
  if (token) localStorage.setItem(CLIENT_TOKEN_KEY, token);
  else localStorage.removeItem(CLIENT_TOKEN_KEY);
}

export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string | null): void {
  if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
  else localStorage.removeItem(ADMIN_TOKEN_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (tokenOverride) {
    headers.Authorization = `Bearer ${tokenOverride}`;
  }

  const response = await fetch(path, { ...options, headers });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.erro || 'Erro ao comunicar com o servidor.');
  }

  return data as T;
}

export const api = {
  getHealth: () =>
    request<{ status: string; database: 'sqlite' | 'postgresql'; productsCount: number; ordersCount: number }>(
      '/api/health'
    ),

  // Autenticação e Perfil
  login: (payload: { email: string; senha: string; expectedRole?: 'cliente' | 'admin' }) =>
    request<{ token: string; user: UserSession }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: { nome: string; email: string; telefone: string; endereco: string; senha: string }) =>
    request<{ token: string; user: UserSession }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: (token: string) => request<UserSession>('/api/auth/me', {}, token),

  updateProfile: (
    payload: { nome: string; email: string; telefone: string; endereco: string },
    token: string
  ) =>
    request<UserSession>(
      '/api/profile',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token
    ),

  // Cardápio / Produtos
  getProducts: () => request<Product[]>('/api/products'),

  createProduct: (product: Omit<Product, 'id'>, adminToken: string) =>
    request<Product>(
      '/api/products',
      {
        method: 'POST',
        body: JSON.stringify(product),
      },
      adminToken
    ),

  updateProduct: (product: Product, adminToken: string) =>
    request<Product>(
      `/api/products/${encodeURIComponent(product.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(product),
      },
      adminToken
    ),

  deleteProduct: (productId: string, adminToken: string) =>
    request<{ sucesso: boolean }>(
      `/api/products/${encodeURIComponent(productId)}`,
      { method: 'DELETE' },
      adminToken
    ),

  // Pedidos e Disponibilidade
  checkAvailability: (date: string) =>
    request<{ disponivel: boolean; pedidosAtivos: number; limiteMaximo: number; motivo?: string }>(
      `/api/orders/availability?date=${encodeURIComponent(date)}`
    ),

  createOrder: (
    payload: {
      dataEntrega: string;
      turno: Turno;
      cliente: CustomerData;
      itens: CartItem[];
      consentimentoLGPD: boolean;
    },
    clientToken?: string | null
  ) =>
    request<Order>(
      '/api/orders',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      clientToken
    ),

  getMyOrders: (clientToken: string) => request<Order[]>('/api/orders/mine', {}, clientToken),

  getOrderByProtocol: (protocol: string) =>
    request<Order>(`/api/orders/protocol/${encodeURIComponent(protocol)}`),

  // Administração
  getAllOrders: (adminToken: string) => request<Order[]>('/api/orders', {}, adminToken),

  updateOrderStatus: (orderId: string, status: OrderStatus, adminToken: string) =>
    request<Order>(
      `/api/orders/${encodeURIComponent(orderId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      adminToken
    ),

  deleteOrder: (orderId: string, adminToken: string) =>
    request<{ sucesso: boolean }>(
      `/api/orders/${encodeURIComponent(orderId)}`,
      { method: 'DELETE' },
      adminToken
    ),

  getStats: (adminToken: string) => request<AdminStats>('/api/stats', {}, adminToken),
};

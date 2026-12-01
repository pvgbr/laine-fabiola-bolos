import {
  AdminStats,
  CartItem,
  CustomerData,
  Order,
  OrderStatus,
  Product,
  RegisteredAccount,
  Turno,
  UserSession,
} from '../types';
import {
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_ACCOUNTS,
  DEFAULT_CUSTOMIZATION_OPTIONS,
} from '../data/mockData';
import {
  verificarDisponibilidadeData,
  gerarNumeroProtocolo,
  autenticarAdmin,
} from '../utils/businessRules';

const CLIENT_TOKEN_KEY = 'confeitaria_client_token_v4';
const ADMIN_TOKEN_KEY = 'confeitaria_admin_token_v4';
const LOCAL_PRODUCTS_KEY = 'confeitaria_local_products_v4';
const LOCAL_ORDERS_KEY = 'confeitaria_local_orders_v4';
const LOCAL_ACCOUNTS_KEY = 'confeitaria_local_accounts_v4';
const LOCAL_USER_KEY = 'confeitaria_local_user_v4';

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

function getLocalProducts(): Product[] {
  try {
    const raw = localStorage.getItem(LOCAL_PRODUCTS_KEY);
    return raw ? JSON.parse(raw) : INITIAL_PRODUCTS;
  } catch {
    return INITIAL_PRODUCTS;
  }
}

function saveLocalProducts(list: Product[]): void {
  localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(list));
}

function getLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    return raw ? JSON.parse(raw) : INITIAL_ORDERS;
  } catch {
    return INITIAL_ORDERS;
  }
}

function saveLocalOrders(list: Order[]): void {
  localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(list));
}

function getLocalAccounts(): RegisteredAccount[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : INITIAL_ACCOUNTS;
  } catch {
    return INITIAL_ACCOUNTS;
  }
}

function saveLocalAccounts(list: RegisteredAccount[]): void {
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(list));
}

export function getSavedUserSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveUserSession(user: UserSession | null): void {
  if (user) localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(LOCAL_USER_KEY);
}

class ApiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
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
  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();

  // Se o servidor retornou HTML (ex: Static Site rewrite para index.html), força fallback local
  if (contentType.includes('text/html') || text.trim().startsWith('<!doctype') || text.trim().startsWith('<html')) {
    throw new TypeError('Static site response instead of JSON API');
  }

  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiHttpError(data?.erro || 'Erro ao processar solicitação.', response.status);
  }

  return data as T;
}

function computeLocalStats(orders: Order[]): AdminStats {
  const ativos = orders.filter((o) => o.status !== 'Cancelado');
  const faturamentoTotal = ativos.reduce((acc, o) => acc + o.valorTotal, 0);
  const ticketMedio = ativos.length > 0 ? faturamentoTotal / ativos.length : 0;
  const statusList: OrderStatus[] = ['Recebido', 'Em produção', 'Pronto para retirada', 'Entregue', 'Cancelado'];
  const porStatus = statusList.map((st) => ({
    status: st,
    count: orders.filter((o) => o.status === st).length,
  }));

  const prodMap = new Map<string, { nome: string; qtd: number; receita: number }>();
  ativos.forEach((o) => {
    o.itens.forEach((item) => {
      const prev = prodMap.get(item.produto.id) || { nome: item.produto.nome, qtd: 0, receita: 0 };
      prev.qtd += item.quantidade;
      prev.receita += item.precoUnitario * item.quantidade;
      prodMap.set(item.produto.id, prev);
    });
  });

  return {
    totalPedidos: orders.length,
    pedidosAtivos: ativos.length,
    faturamentoTotal,
    ticketMedio,
    porStatus,
    rankingProdutos: Array.from(prodMap.values()).sort((a, b) => b.qtd - a.qtd),
    databaseEngine: 'sqlite',
  };
}

export const api = {
  getHealth: async () => {
    try {
      return await request<{
        status: string;
        database: 'sqlite' | 'postgresql';
        productsCount: number;
        ordersCount: number;
      }>('/api/health');
    } catch {
      return {
        status: 'ok',
        database: 'sqlite' as const,
        productsCount: getLocalProducts().length,
        ordersCount: getLocalOrders().length,
      };
    }
  },

  login: async (payload: { email: string; senha: string; expectedRole?: 'cliente' | 'admin' }) => {
    try {
      const res = await request<{ token: string; user: UserSession }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.user.role === 'cliente') saveUserSession(res.user);
      return res;
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const emailNorm = payload.email.trim().toLowerCase();
      if (payload.expectedRole === 'admin') {
        if (!autenticarAdmin(emailNorm, payload.senha)) {
          throw new Error('Credenciais administrativas inválidas.');
        }
        return {
          token: 'local-admin-token',
          user: {
            nome: 'Laine & Fabíola (Confeiteiras)',
            email: 'admin@laineefabiola.com.br',
            telefone: '(35) 99999-8888',
            endereco: 'Rua Cel. Rennó, 142 - Centro, Itajubá - MG',
            role: 'admin' as const,
            autenticado: true,
          },
        };
      }
      const found = getLocalAccounts().find(
        (a) => a.role === 'cliente' && a.email.toLowerCase() === emailNorm && a.senha === payload.senha
      );
      if (!found) throw new Error('E-mail ou senha incorretos.');
      const user: UserSession = {
        nome: found.nome,
        email: found.email,
        telefone: found.telefone,
        endereco: found.endereco,
        role: 'cliente',
        autenticado: true,
      };
      saveUserSession(user);
      return { token: `local-client-${found.email}`, user };
    }
  },

  register: async (payload: { nome: string; email: string; telefone: string; endereco: string; senha: string }) => {
    try {
      const res = await request<{ token: string; user: UserSession }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      saveUserSession(res.user);
      return res;
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const accounts = getLocalAccounts();
      const emailNorm = payload.email.trim().toLowerCase();
      if (accounts.some((a) => a.email.toLowerCase() === emailNorm)) {
        throw new Error('Já existe uma conta cadastrada com este e-mail.');
      }
      const newAcc: RegisteredAccount = {
        nome: payload.nome.trim(),
        email: emailNorm,
        telefone: payload.telefone.trim(),
        endereco: payload.endereco.trim() || 'Itajubá - MG',
        senha: payload.senha,
        role: 'cliente',
      };
      saveLocalAccounts([...accounts, newAcc]);
      const user: UserSession = {
        nome: newAcc.nome,
        email: newAcc.email,
        telefone: newAcc.telefone,
        endereco: newAcc.endereco,
        role: 'cliente',
        autenticado: true,
      };
      saveUserSession(user);
      return { token: `local-client-${newAcc.email}`, user };
    }
  },

  getMe: async (token: string) => {
    try {
      const user = await request<UserSession>('/api/auth/me', {}, token);
      saveUserSession(user);
      return user;
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const saved = getSavedUserSession();
      if (saved) return saved;
      throw new Error('Sessão não encontrada.');
    }
  },

  updateProfile: async (
    payload: { nome: string; email: string; telefone: string; endereco: string },
    token: string
  ) => {
    try {
      const updated = await request<UserSession>(
        '/api/profile',
        { method: 'PUT', body: JSON.stringify(payload) },
        token
      );
      saveUserSession(updated);
      return updated;
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const updated: UserSession = {
        nome: payload.nome.trim(),
        email: payload.email.trim().toLowerCase(),
        telefone: payload.telefone.trim(),
        endereco: payload.endereco.trim(),
        role: 'cliente',
        autenticado: true,
      };
      saveUserSession(updated);
      return updated;
    }
  },

  getProducts: async () => {
    try {
      const prods = await request<Product[]>('/api/products');
      saveLocalProducts(prods);
      return prods;
    } catch {
      return getLocalProducts();
    }
  },

  createProduct: async (product: Omit<Product, 'id'>, adminToken: string) => {
    try {
      return await request<Product>(
        '/api/products',
        { method: 'POST', body: JSON.stringify(product) },
        adminToken
      );
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const created: Product = {
        ...product,
        id: `prod-${Date.now()}`,
        ...(product.personalizavel ? DEFAULT_CUSTOMIZATION_OPTIONS : {}),
      };
      const next = [created, ...getLocalProducts()];
      saveLocalProducts(next);
      return created;
    }
  },

  updateProduct: async (product: Product, adminToken: string) => {
    try {
      return await request<Product>(
        `/api/products/${encodeURIComponent(product.id)}`,
        { method: 'PUT', body: JSON.stringify(product) },
        adminToken
      );
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const next = getLocalProducts().map((p) => (p.id === product.id ? product : p));
      saveLocalProducts(next);
      return product;
    }
  },

  deleteProduct: async (productId: string, adminToken: string) => {
    try {
      return await request<{ sucesso: boolean }>(
        `/api/products/${encodeURIComponent(productId)}`,
        { method: 'DELETE' },
        adminToken
      );
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      saveLocalProducts(getLocalProducts().filter((p) => p.id !== productId));
      return { sucesso: true };
    }
  },

  checkAvailability: async (date: string) => {
    try {
      return await request<{
        disponivel: boolean;
        pedidosAtivos: number;
        limiteMaximo: number;
        motivo?: string;
      }>(`/api/orders/availability?date=${encodeURIComponent(date)}`);
    } catch {
      return verificarDisponibilidadeData(date, getLocalOrders());
    }
  },

  createOrder: async (
    payload: {
      dataEntrega: string;
      turno: Turno;
      cliente: CustomerData;
      itens: CartItem[];
      consentimentoLGPD: boolean;
    },
    clientToken?: string | null
  ) => {
    try {
      const created = await request<Order>(
        '/api/orders',
        { method: 'POST', body: JSON.stringify(payload) },
        clientToken
      );
      const localOrders = getLocalOrders();
      saveLocalOrders([created, ...localOrders.filter((o) => o.id !== created.id)]);
      return created;
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const localOrders = getLocalOrders();
      const validacao = verificarDisponibilidadeData(payload.dataEntrega, localOrders);
      if (!validacao.disponivel) {
        throw new Error(validacao.motivo || 'Data de entrega indisponível.');
      }
      const now = new Date();
      const newOrder: Order = {
        id: gerarNumeroProtocolo(),
        dataCriacao: `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`,
        dataEntrega: payload.dataEntrega,
        turno: payload.turno,
        cliente: payload.cliente,
        itens: payload.itens,
        valorTotal: payload.itens.reduce((acc, i) => acc + i.precoUnitario * i.quantidade, 0),
        status: 'Recebido',
        consentimentoLGPD: payload.consentimentoLGPD,
      };
      saveLocalOrders([newOrder, ...localOrders]);
      return newOrder;
    }
  },

  getMyOrders: async (clientToken: string, userEmail?: string) => {
    try {
      return await request<Order[]>('/api/orders/mine', {}, clientToken);
    } catch {
      const emailNorm = (userEmail || getSavedUserSession()?.email || '').toLowerCase();
      return getLocalOrders().filter((o) => o.cliente.email.toLowerCase() === emailNorm);
    }
  },

  getOrderByProtocol: async (protocol: string) => {
    try {
      return await request<Order>(`/api/orders/protocol/${encodeURIComponent(protocol)}`);
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const query = protocol.trim().toUpperCase();
      const withHash = query.startsWith('#') ? query : `#${query}`;
      const found = getLocalOrders().find(
        (o) => o.id.toUpperCase() === query || o.id.toUpperCase() === withHash
      );
      if (!found) throw new Error('Nenhuma encomenda encontrada com este protocolo.');
      return found;
    }
  },

  getAllOrders: async (adminToken: string) => {
    try {
      const orders = await request<Order[]>('/api/orders', {}, adminToken);
      saveLocalOrders(orders);
      return orders;
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      return getLocalOrders();
    }
  },

  updateOrderStatus: async (orderId: string, status: OrderStatus, adminToken: string) => {
    try {
      return await request<Order>(
        `/api/orders/${encodeURIComponent(orderId)}/status`,
        { method: 'PATCH', body: JSON.stringify({ status }) },
        adminToken
      );
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      const orders = getLocalOrders().map((o) => (o.id === orderId ? { ...o, status } : o));
      saveLocalOrders(orders);
      return orders.find((o) => o.id === orderId)!;
    }
  },

  deleteOrder: async (orderId: string, adminToken: string) => {
    try {
      return await request<{ sucesso: boolean }>(
        `/api/orders/${encodeURIComponent(orderId)}`,
        { method: 'DELETE' },
        adminToken
      );
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      saveLocalOrders(getLocalOrders().filter((o) => o.id !== orderId));
      return { sucesso: true };
    }
  },

  getStats: async (adminToken: string) => {
    try {
      return await request<AdminStats>('/api/stats', {}, adminToken);
    } catch (err) {
      if (err instanceof ApiHttpError) throw err;
      return computeLocalStats(getLocalOrders());
    }
  },
};

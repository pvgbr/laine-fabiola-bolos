import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Category,
  Product,
  CartItem,
  Order,
  UserSession,
  CustomizationSelection,
  Turno,
  CustomerData,
  OrderStatus,
  ToastMessage,
  AdminStats,
} from './types';
import { INITIAL_PRODUCTS, INITIAL_ORDERS } from './data/mockData';
import {
  api,
  getClientToken,
  setClientToken,
  getAdminToken,
  setAdminToken,
  getSavedUserSession,
  saveUserSession,
} from './services/api';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { CustomizerModal } from './components/CustomizerModal';
import { CartDrawer } from './components/CartDrawer';
import { OrderSuccessModal } from './components/OrderSuccessModal';
import { UserProfileModal } from './components/UserProfileModal';
import { SearchProtocolModal } from './components/SearchProtocolModal';
import { AdminDashboard, AdminTab } from './components/AdminDashboard';
import { AuthModal, AuthModalMode } from './components/AuthModal';
import { ToastContainer } from './components/ToastContainer';
import {
  Sparkles,
  Calendar,
  ShieldCheck,
  Clock,
  Search,
  MessageSquare,
  SlidersHorizontal,
  ArrowDown,
  X,
  ArrowUpDown,
} from 'lucide-react';

type SortOption = 'destaques' | 'menor-preco' | 'maior-preco' | 'alfabetica';

const GUEST_USER: UserSession = {
  nome: '',
  email: '',
  telefone: '',
  endereco: '',
  role: 'cliente',
  autenticado: false,
};

export const App: React.FC = () => {
  // 1. Produtos e Pedidos vindos da API + Banco SQL
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [databaseEngine, setDatabaseEngine] = useState<'sqlite' | 'postgresql'>('sqlite');

  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);

  // Carrinho persiste localmente até finalizar a compra
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('confeitaria_cart_v3');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('confeitaria_cart_v3', JSON.stringify(cart));
  }, [cart]);

  // Autenticação
  const [user, setUser] = useState<UserSession>(() => getSavedUserSession() || GUEST_USER);
  const [clientToken, setClientTokenState] = useState<string | null>(() => getClientToken());
  const [adminToken, setAdminTokenState] = useState<string | null>(() => getAdminToken());

  // 2. Navegação e Filtros
  const [currentCategory, setCurrentCategory] = useState<Category>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('destaques');
  const [isAdminView, setIsAdminView] = useState<boolean>(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('agenda');

  // 3. Modais e Toasts
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customizerProduct, setCustomizerProduct] = useState<Product | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthModalMode>('login');
  const [lastConfirmedOrder, setLastConfirmedOrder] = useState<Order | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((texto: string, tipo: ToastMessage['tipo'] = 'sucesso') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, tipo, texto }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const loadAdminData = useCallback(async (token: string) => {
    const [ordersData, statsData] = await Promise.all([
      api.getAllOrders(token),
      api.getStats(token),
    ]);
    setAdminOrders(ordersData);
    setAdminStats(statsData);
    setDatabaseEngine(statsData.databaseEngine);
  }, []);

  // Carregamento inicial da API
  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const [healthRes, prods] = await Promise.all([api.getHealth(), api.getProducts()]);
        if (!active) return;
        setDatabaseEngine(healthRes.database);
        setProducts(prods);
      } catch {
        if (!active) return;
        setProducts(INITIAL_PRODUCTS);
      } finally {
        if (active) setIsLoadingProducts(false);
      }

      // Restaura sessão de cliente se houver token ou sessão salva
      const savedClient = getClientToken();
      const savedSession = getSavedUserSession();
      if (savedClient) {
        try {
          const me = await api.getMe(savedClient);
          const orders = await api.getMyOrders(savedClient, me.email);
          if (!active) return;
          setUser(me);
          setMyOrders(orders);
        } catch {
          setClientToken(null);
          if (active) setClientTokenState(null);
        }
      } else if (savedSession?.autenticado) {
        const orders = await api.getMyOrders('', savedSession.email).catch(() => []);
        if (active) setMyOrders(orders);
      }

      // Restaura sessão admin se houver token válido
      const savedAdmin = getAdminToken();
      if (savedAdmin) {
        try {
          await loadAdminData(savedAdmin);
        } catch {
          setAdminToken(null);
          if (active) setAdminTokenState(null);
        }
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  // Suporte a ?view=... para demonstração direta de telas (autenticando na API quando preciso)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (!view) return;

    async function openDemoView() {
      const list = products.length > 0 ? products : await api.getProducts().catch(() => INITIAL_PRODUCTS);

      if (view === 'customizer') {
        setCustomizerProduct(list[0] || INITIAL_PRODUCTS[0]);
      } else if (view === 'cart') {
        setCart((prev) =>
          prev.length > 0
            ? prev
            : [
                {
                  id: 'item-demo-1',
                  produto: list[0] || INITIAL_PRODUCTS[0],
                  precoUnitario: 165.0,
                  quantidade: 1,
                  personalizacao: {
                    tamanho: { nome: 'Médio (2,5 kg)', fatias: '22 a 25 fatias', acrescimo: 65 },
                    massa: { nome: 'Pão de Ló de Baunilha Tradicional', acrescimo: 0 },
                    recheio: { nome: 'Ninho com Morangos Frescos', acrescimo: 15 },
                    cobertura: { nome: 'Chantininho Estilizado', acrescimo: 0 },
                    observacao: 'Escrever "Parabéns Maria" na plaquinha',
                  },
                },
              ]
        );
        setIsCartOpen(true);
      } else if (view === 'login') {
        setAuthMode('login');
        setIsAuthOpen(true);
      } else if (view === 'admin' || view === 'admin-catalog' || view === 'admin-reports') {
        try {
          const authRes = await api.login({
            email: 'admin@laineefabiola.com.br',
            senha: 'confeitaria2026',
            expectedRole: 'admin',
          });
          setAdminToken(authRes.token);
          setAdminTokenState(authRes.token);
          await loadAdminData(authRes.token);
          setAdminTab(
            view === 'admin-catalog' ? 'cardapio' : view === 'admin-reports' ? 'relatorios' : 'agenda'
          );
          setIsAdminView(true);
        } catch {
          setAuthMode('admin');
          setIsAuthOpen(true);
        }
      } else if (view === 'profile') {
        try {
          const authRes = await api.login({
            email: 'paulo.vinicius@unifei.edu.br',
            senha: '123456',
            expectedRole: 'cliente',
          });
          setClientToken(authRes.token);
          setClientTokenState(authRes.token);
          setUser(authRes.user);
          const orders = await api.getMyOrders(authRes.token);
          setMyOrders(orders);
          setIsProfileOpen(true);
        } catch {
          setIsProfileOpen(true);
        }
      } else if (view === 'success') {
        try {
          const ord = await api.getOrderByProtocol('#LF-2026-1011');
          setLastConfirmedOrder(ord);
        } catch {
          setLastConfirmedOrder(INITIAL_ORDERS[0]);
        }
      }
    }

    openDemoView();
  }, []);

  const filteredAndSortedProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = products.filter((p) => {
      const matchesCategory = currentCategory === 'Todos' || p.categoria === currentCategory;
      const matchesSearch =
        !query ||
        p.nome.toLowerCase().includes(query) ||
        p.descricao.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    const sorted = [...filtered];
    if (sortBy === 'menor-preco') {
      sorted.sort((a, b) => a.precoBase - b.precoBase);
    } else if (sortBy === 'maior-preco') {
      sorted.sort((a, b) => b.precoBase - a.precoBase);
    } else if (sortBy === 'alfabetica') {
      sorted.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    } else {
      sorted.sort((a, b) => Number(Boolean(b.destaque)) - Number(Boolean(a.destaque)));
    }
    return sorted;
  }, [products, currentCategory, searchQuery, sortBy]);

  const handleQuickAdd = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.produto.id === product.id && !item.personalizacao);
      if (existing) {
        return prev.map((item) =>
          item.id === existing.id ? { ...item, quantidade: item.quantidade + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: `item-${Date.now()}`,
          produto: product,
          precoUnitario: product.precoBase,
          quantidade: 1,
        },
      ];
    });
    showToast(`${product.nome} adicionado ao carrinho.`);
    setIsCartOpen(true);
  };

  const handleCustomAddToCart = (
    product: Product,
    customization: CustomizationSelection,
    calculatedPrice: number
  ) => {
    setCart((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        produto: product,
        personalizacao: customization,
        precoUnitario: calculatedPrice,
        quantidade: 1,
      },
    ]);
    showToast(`Bolo personalizado adicionado (${product.nome}).`);
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantidade + delta;
            return newQty > 0 ? { ...item, quantidade: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
    showToast('Item removido do carrinho.', 'info');
  };

  const handleConfirmOrder = async ({
    dataEntrega,
    turno,
    cliente,
    consentimentoLGPD,
  }: {
    dataEntrega: string;
    turno: Turno;
    cliente: CustomerData;
    consentimentoLGPD: boolean;
  }) => {
    const newOrder = await api.createOrder(
      {
        dataEntrega,
        turno,
        cliente,
        itens: [...cart],
        consentimentoLGPD,
      },
      clientToken
    );

    const nextUser: UserSession = {
      id: user.id,
      nome: cliente.nome,
      telefone: cliente.telefone,
      email: cliente.email,
      endereco: cliente.endereco,
      role: 'cliente',
      autenticado: true,
    };
    setUser(nextUser);
    saveUserSession(nextUser);

    if (clientToken) {
      const refreshedOrders = await api
        .getMyOrders(clientToken, cliente.email)
        .catch(() => [newOrder, ...myOrders]);
      setMyOrders(
        refreshedOrders.some((o) => o.id === newOrder.id)
          ? refreshedOrders
          : [newOrder, ...refreshedOrders]
      );
    } else {
      setMyOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
    }

    if (adminToken) {
      await loadAdminData(adminToken).catch(() => {});
    }

    setCart([]);
    setIsCartOpen(false);
    setLastConfirmedOrder(newOrder);
    showToast(`Encomenda ${newOrder.id} gravada no banco com sucesso!`);
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    if (!adminToken) return;
    try {
      await api.updateOrderStatus(orderId, newStatus, adminToken);
      await loadAdminData(adminToken);
      showToast(`Status do pedido ${orderId} atualizado para "${newStatus}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar status.', 'erro');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!adminToken) return;
    try {
      await api.deleteOrder(orderId, adminToken);
      await loadAdminData(adminToken);
      showToast(`Pedido ${orderId} removido da agenda.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao remover pedido.', 'erro');
    }
  };

  const handleAddProduct = async (newProduct: Omit<Product, 'id'>) => {
    if (!adminToken) return;
    try {
      const created = await api.createProduct(newProduct, adminToken);
      setProducts((prev) => [created, ...prev]);
      showToast(`Produto "${created.nome}" salvo no cardápio!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao cadastrar produto.', 'erro');
    }
  };

  const handleUpdateProduct = async (updatedProduct: Product) => {
    if (!adminToken) return;
    try {
      const saved = await api.updateProduct(updatedProduct, adminToken);
      setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      showToast(`Produto "${saved.nome}" atualizado.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar produto.', 'erro');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!adminToken) return;
    try {
      await api.deleteProduct(productId, adminToken);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      showToast('Produto removido do cardápio.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao excluir produto.', 'erro');
    }
  };

  const handleToggleAdminView = async () => {
    if (isAdminView) {
      setIsAdminView(false);
      return;
    }
    if (adminToken) {
      try {
        await loadAdminData(adminToken);
        setIsAdminView(true);
      } catch {
        setAdminToken(null);
        setAdminTokenState(null);
        setAuthMode('admin');
        setIsAuthOpen(true);
      }
    } else {
      setAuthMode('admin');
      setIsAuthOpen(true);
    }
  };

  const handleLogoutClient = () => {
    setClientToken(null);
    setClientTokenState(null);
    saveUserSession(null);
    setUser(GUEST_USER);
    setMyOrders([]);
    showToast('Você saiu da sua conta.', 'info');
  };

  const handleOpenCustomCake = () => {
    const customCake =
      products.find((p) => p.personalizavel && p.categoria === 'Bolos de Festa') ||
      products.find((p) => p.personalizavel) ||
      INITIAL_PRODUCTS[0];
    setCustomizerProduct(customCake);
  };

  const handleOpenSearchOrders = async () => {
    if (user.autenticado && (clientToken || user.email)) {
      api
        .getMyOrders(clientToken || '', user.email)
        .then((orders) => {
          setMyOrders((prev) => {
            const map = new Map<string, Order>();
            [...orders, ...prev].forEach((o) => {
              if (o.cliente.email.toLowerCase() === user.email.toLowerCase()) {
                map.set(o.id, o);
              }
            });
            return Array.from(map.values());
          });
        })
        .catch(() => {});
    }
    setIsSearchOpen(true);
  };

  const handleLogoutAdmin = () => {
    setAdminToken(null);
    setAdminTokenState(null);
    setAdminOrders([]);
    setAdminStats(null);
    setIsAdminView(false);
    showToast('Sessão administrativa encerrada.', 'info');
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('cardapio');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] font-sans selection:bg-[#EADFCF] selection:text-[#2C221E]">
      {/* Barra de Navegação */}
      <Navbar
        currentCategory={currentCategory}
        onSelectCategory={setCurrentCategory}
        cartCount={cart.reduce((acc, i) => acc + i.quantidade, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenProfile={async () => {
          if (clientToken) {
            api.getMyOrders(clientToken).then(setMyOrders).catch(() => {});
          }
          setIsProfileOpen(true);
        }}
        onOpenAuth={() => {
          setAuthMode('login');
          setIsAuthOpen(true);
        }}
        user={user}
        isAdminView={isAdminView}
        isAdminAuthenticated={Boolean(adminToken)}
        onToggleAdminView={handleToggleAdminView}
        onOpenSearchProtocol={handleOpenSearchOrders}
      />

      {/* Conteúdo Principal */}
      <main className="flex-1">
        {isAdminView ? (
          <AdminDashboard
            orders={adminOrders}
            products={products}
            stats={adminStats}
            databaseEngine={databaseEngine}
            initialTab={adminTab}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onDeleteOrder={handleDeleteOrder}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onExitAdmin={() => setIsAdminView(false)}
            onLogoutAdmin={handleLogoutAdmin}
          />
        ) : (
          <div>
            {/* Banner Editorial (Hero) em 2 Colunas */}
            <section className="relative overflow-hidden bg-gradient-to-br from-[#F2EAE0] via-[#F7F1E8] to-[#FAF7F2] py-10 sm:py-16 border-b border-[#EADFCF]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                  {/* Coluna Esquerda */}
                  <div className="lg:col-span-7">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#A8532B] text-xs font-bold uppercase tracking-wider mb-4 border border-[#E3D4C1] shadow-2xs">
                      <Sparkles className="w-3.5 h-3.5" /> Confeitaria Artesanal em Itajubá
                    </div>
                    <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#2C221E] leading-[1.15] tracking-tight">
                      Bolos artesanais feitos à mão para momentos inesquecíveis.
                    </h1>
                    <p className="mt-4 text-sm sm:text-base text-[#6E5D53] leading-relaxed max-w-xl">
                      Escolha entre {products.length || 16} receitas de bolos, doces finos, tortas e kits festa.
                      Personalize o seu pedido com preço na hora e garanta sua vaga na agenda da semana.
                    </p>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        onClick={scrollToCatalog}
                        className="px-5 py-3 bg-[#A8532B] hover:bg-[#8F431E] text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm flex items-center gap-2 transition-colors"
                      >
                        <span>Explorar Cardápio</span>
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleOpenCustomCake}
                        className="px-5 py-3 bg-[#2C221E] hover:bg-[#3D302A] text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm flex items-center gap-2 transition-colors"
                      >
                        <SlidersHorizontal className="w-4 h-4 text-[#E6B17E]" />
                        <span>Bolo Sob Encomenda</span>
                      </button>
                      <button
                        onClick={handleOpenSearchOrders}
                        className="px-5 py-3 bg-white hover:bg-[#F5ECE0] text-[#2C221E] border border-[#DFCBB5] text-xs sm:text-sm font-bold rounded-xl shadow-2xs flex items-center gap-2 transition-colors"
                      >
                        <Search className="w-4 h-4 text-[#A8532B]" />
                        <span>Acompanhar Encomenda</span>
                      </button>
                    </div>

                    <div className="mt-7 flex flex-wrap gap-2.5 text-xs font-semibold text-[#6E5D53]">
                      <div className="flex items-center gap-1.5 bg-white/90 px-3 py-1.5 rounded-xl border border-[#EADFCF] shadow-2xs">
                        <Clock className="w-4 h-4 text-[#A8532B]" />
                        <span>Antecedência de 3 dias úteis</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-white/90 px-3 py-1.5 rounded-xl border border-[#EADFCF] shadow-2xs">
                        <Calendar className="w-4 h-4 text-[#A8532B]" />
                        <span>Até 5 encomendas por dia</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-white/90 px-3 py-1.5 rounded-xl border border-[#EADFCF] shadow-2xs">
                        <ShieldCheck className="w-4 h-4 text-emerald-700" />
                        <span>Ingredientes selecionados</span>
                      </div>
                    </div>
                  </div>

                  {/* Coluna Direita: Imagem em Destaque */}
                  <div className="lg:col-span-5 hidden sm:block">
                    <div className="relative rounded-3xl overflow-hidden border-4 border-white shadow-xl aspect-4/3 bg-[#EADFCF]">
                      <img
                        src={products[0]?.imagem || INITIAL_PRODUCTS[0].imagem}
                        alt="Bolo artesanal Laine e Fabíola"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#231A16]/75 via-transparent to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-xs rounded-2xl p-3.5 border border-[#EADFCF] flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#A8532B]">
                            Sob Encomenda
                          </p>
                          <p className="font-serif text-sm font-bold text-[#2C221E]">
                            Personalize massa, recheio e tamanho
                          </p>
                        </div>
                        <button
                          onClick={handleOpenCustomCake}
                          className="px-3 py-1.5 bg-[#A8532B] hover:bg-[#8F431E] text-white text-xs font-bold rounded-xl shrink-0 transition-colors"
                        >
                          Montar Bolo
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Vitrine de Produtos */}
            <section id="cardapio" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2C221E]">
                    {currentCategory === 'Todos' ? 'Nosso Cardápio Completo' : currentCategory}
                  </h2>
                  <p className="text-xs text-[#8C6D58] mt-1">
                    {isLoadingProducts
                      ? 'Carregando cardápio artesanal...'
                      : `Exibindo ${filteredAndSortedProducts.length} ${
                          filteredAndSortedProducts.length === 1 ? 'opção disponível' : 'opções disponíveis'
                        } para encomenda`}
                  </p>
                </div>

                {/* Busca e Ordenação */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#8C6D58] absolute left-3.5 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar bolo, doce, torta ou kit..."
                      className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs text-[#2C221E] outline-hidden focus:border-[#A8532B] shadow-2xs"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-2 text-stone-400 hover:text-[#2C221E]"
                        title="Limpar busca"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 bg-white border border-[#EADFCF] rounded-xl px-3 py-1.5 shadow-2xs">
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#A8532B]" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Ordenar cardápio"
                      className="bg-transparent text-xs font-semibold text-[#2C221E] outline-hidden cursor-pointer"
                    >
                      <option value="destaques">Mais Pedidos</option>
                      <option value="menor-preco">Menor Preço</option>
                      <option value="maior-preco">Maior Preço</option>
                      <option value="alfabetica">Ordem Alfabética (A–Z)</option>
                    </select>
                  </div>
                </div>
              </div>

              {isLoadingProducts ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-2xl border border-[#EADFCF] overflow-hidden animate-pulse"
                    >
                      <div className="aspect-4/3 bg-[#EDE3D5]" />
                      <div className="p-5 space-y-3">
                        <div className="h-5 bg-[#EDE3D5] rounded w-3/4" />
                        <div className="h-3 bg-[#F4ECE1] rounded w-full" />
                        <div className="h-3 bg-[#F4ECE1] rounded w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredAndSortedProducts.length === 0 ? (
                <div className="bg-white p-12 rounded-2xl border border-dashed border-[#D8BEA7] text-center">
                  <p className="font-serif text-lg font-bold text-[#2C221E]">
                    Nenhum item encontrado para "{searchQuery}"
                  </p>
                  <p className="text-xs text-[#7A695F] mt-1">
                    Tente buscar outro sabor ou limpar os filtros de categoria.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentCategory('Todos');
                    }}
                    className="mt-4 px-4 py-2 bg-[#A8532B] text-white text-xs font-bold rounded-xl"
                  >
                    Ver Todo o Cardápio
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {filteredAndSortedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onOpenCustomizer={(p) => setCustomizerProduct(p)}
                      onQuickAdd={handleQuickAdd}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Seção Como Funciona */}
            <section className="bg-[#F3ECE2] border-t border-[#EADFCF] py-12">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-xl mx-auto mb-8">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#A8532B]">
                    Simples e Rápido
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-[#2C221E] mt-1">
                    Como fazer sua encomenda
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="bg-white p-6 rounded-2xl border border-[#EADFCF] shadow-2xs">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF2EB] text-[#A8532B] flex items-center justify-center mb-3">
                      <SlidersHorizontal className="w-5 h-5" />
                    </div>
                    <h3 className="font-serif text-base font-bold text-[#2C221E]">
                      1. Escolha e Personalize
                    </h3>
                    <p className="text-xs text-[#6E5D53] mt-1.5 leading-relaxed">
                      Selecione doces, tortas, kits ou personalize a massa, o recheio, a cobertura e o tamanho do bolo vendo o preço na hora.
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-[#EADFCF] shadow-2xs">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF2EB] text-[#A8532B] flex items-center justify-center mb-3">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <h3 className="font-serif text-base font-bold text-[#2C221E]">
                      2. Agende sua Data
                    </h3>
                    <p className="text-xs text-[#6E5D53] mt-1.5 leading-relaxed">
                      Escolha uma data com pelo menos 3 dias úteis e confira a disponibilidade em tempo real na nossa agenda (até 5 pedidos/dia).
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-[#EADFCF] shadow-2xs">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <h3 className="font-serif text-base font-bold text-[#2C221E]">
                      3. Confirme no WhatsApp
                    </h3>
                    <p className="text-xs text-[#6E5D53] mt-1.5 leading-relaxed">
                      Ao finalizar, seu pedido é salvo com protocolo exclusivo e você envia o resumo pronto para o nosso WhatsApp em um clique.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Rodapé */}
      <footer className="bg-[#231A16] text-[#A8988D] py-10 border-t border-[#362A24] text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div>
            <h3 className="font-serif text-base font-bold text-[#FAF7F2]">Laine &amp; Fabíola Bolos</h3>
            <p className="text-[#B8A79D] mt-1">
              Ateliê de Confeitaria Artesanal • Rua Cel. Rennó, 142 - Centro, Itajubá - MG
            </p>
            <p className="text-[#8C7A70] text-[11px] mt-0.5">
              Atendimento: Segunda a Sábado, 09h às 18h • WhatsApp: (35) 99999-8888
            </p>
          </div>

          <div className="text-[#8C7A70] text-[11px]">
            <p>Sistema de Gestão de Encomendas Sob Medida</p>
            <p className="mt-0.5">Desenvolvido para ECOT11A – UNIFEI • Paulo Vinícius G. B. Rodrigues</p>
          </div>
        </div>
      </footer>

      {/* Modais e Drawers */}
      {customizerProduct && (
        <CustomizerModal
          product={customizerProduct}
          customizableProducts={products.length > 0 ? products : INITIAL_PRODUCTS}
          onSelectProduct={(p) => setCustomizerProduct(p)}
          onClose={() => setCustomizerProduct(null)}
          onAddToCart={handleCustomAddToCart}
        />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        orders={adminOrders.length > 0 ? adminOrders : myOrders}
        onConfirmOrder={handleConfirmOrder}
        initialCustomerData={
          user.autenticado
            ? {
                nome: user.nome,
                telefone: user.telefone,
                email: user.email,
                endereco: user.endereco,
                retiradaNaLoja: true,
              }
            : undefined
        }
      />

      <OrderSuccessModal
        order={lastConfirmedOrder}
        onClose={() => setLastConfirmedOrder(null)}
        onGoToProfile={() => {
          if (user.autenticado) {
            setIsProfileOpen(true);
          } else {
            setAuthMode('login');
            setIsAuthOpen(true);
          }
        }}
      />

      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        user={user}
        onUpdateUser={async (updated) => {
          if (clientToken) {
            const saved = await api.updateProfile(
              {
                nome: updated.nome,
                email: updated.email,
                telefone: updated.telefone,
                endereco: updated.endereco,
              },
              clientToken
            );
            setUser(saved);
          } else {
            setUser(updated);
          }
          showToast('Dados do perfil salvos no banco com sucesso!');
        }}
        onLogout={handleLogoutClient}
        userOrders={myOrders}
      />

      <SearchProtocolModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        user={user}
        userOrders={myOrders}
        onOpenAuth={() => {
          setIsSearchOpen(false);
          setAuthMode('login');
          setIsAuthOpen(true);
        }}
      />

      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={async (loggedUser, token) => {
          setClientToken(token);
          setClientTokenState(token);
          setUser(loggedUser);
          const orders = await api.getMyOrders(token).catch(() => []);
          setMyOrders(orders);
          showToast(`Bem-vindo(a), ${loggedUser.nome.split(' ')[0]}!`);
        }}
        onAdminLoginSuccess={async (token) => {
          setAdminToken(token);
          setAdminTokenState(token);
          await loadAdminData(token);
          setAdminTab('agenda');
          setIsAdminView(true);
          showToast('Acesso ao Painel da Confeiteira liberado.');
        }}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
};

export default App;

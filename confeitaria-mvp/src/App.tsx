import React, { useState, useEffect, useCallback } from 'react';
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
  RegisteredAccount,
  ToastMessage,
} from './types';
import {
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_USER,
  INITIAL_ACCOUNTS,
} from './data/mockData';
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
import { gerarNumeroProtocolo } from './utils/businessRules';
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
} from 'lucide-react';

export const App: React.FC = () => {
  // 1. Estados com persistência local
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('confeitaria_products_v2');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('confeitaria_orders_v2');
    return saved ? JSON.parse(saved) : INITIAL_ORDERS;
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('confeitaria_cart_v2');
    return saved ? JSON.parse(saved) : [];
  });

  const [user, setUser] = useState<UserSession>(() => {
    const saved = localStorage.getItem('confeitaria_user_v2');
    return saved ? JSON.parse(saved) : INITIAL_USER;
  });

  const [accounts, setAccounts] = useState<RegisteredAccount[]>(() => {
    const saved = localStorage.getItem('confeitaria_accounts_v2');
    return saved ? JSON.parse(saved) : INITIAL_ACCOUNTS;
  });

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('confeitaria_admin_auth_v2') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('confeitaria_products_v2', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('confeitaria_orders_v2', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('confeitaria_cart_v2', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('confeitaria_user_v2', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem('confeitaria_accounts_v2', JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem('confeitaria_admin_auth_v2', String(isAdminAuthenticated));
  }, [isAdminAuthenticated]);

  // 2. Navegação e Filtros
  const [currentCategory, setCurrentCategory] = useState<Category>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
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

  // Suporte a ?view=... para demonstração direta de telas
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (view === 'customizer') {
      setCustomizerProduct(products[0] || INITIAL_PRODUCTS[0]);
    } else if (view === 'cart') {
      setCart((prev) =>
        prev.length > 0
          ? prev
          : [
              {
                id: 'item-demo-1',
                produto: products[0] || INITIAL_PRODUCTS[0],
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
    } else if (view === 'admin') {
      setIsAdminAuthenticated(true);
      setAdminTab('agenda');
      setIsAdminView(true);
    } else if (view === 'admin-catalog') {
      setIsAdminAuthenticated(true);
      setAdminTab('cardapio');
      setIsAdminView(true);
    } else if (view === 'admin-reports') {
      setIsAdminAuthenticated(true);
      setAdminTab('relatorios');
      setIsAdminView(true);
    } else if (view === 'profile') {
      setIsProfileOpen(true);
    } else if (view === 'success') {
      setLastConfirmedOrder(orders[0] || INITIAL_ORDERS[0]);
    }
  }, []);

  const filteredProducts = products.filter((p) => {
    const matchesCategory = currentCategory === 'Todos' || p.categoria === currentCategory;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      p.nome.toLowerCase().includes(query) ||
      p.descricao.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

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

  const handleConfirmOrder = ({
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
    const valorTotal = cart.reduce((acc, item) => acc + item.precoUnitario * item.quantidade, 0);
    const now = new Date();
    const formattedDateTime = `${now.toISOString().split('T')[0]} ${now
      .toTimeString()
      .slice(0, 5)}`;

    const newOrder: Order = {
      id: gerarNumeroProtocolo(),
      dataCriacao: formattedDateTime,
      dataEntrega,
      turno,
      cliente,
      itens: [...cart],
      valorTotal,
      status: 'Recebido',
      consentimentoLGPD,
    };

    setOrders((prev) => [newOrder, ...prev]);

    setUser((prev) => ({
      ...prev,
      nome: cliente.nome,
      telefone: cliente.telefone,
      email: cliente.email,
      endereco: cliente.endereco,
      autenticado: true,
    }));

    setCart([]);
    setIsCartOpen(false);
    setLastConfirmedOrder(newOrder);
    showToast(`Encomenda ${newOrder.id} confirmada!`);
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    showToast(`Status do pedido ${orderId} atualizado para "${newStatus}".`);
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    showToast(`Pedido ${orderId} removido da agenda.`, 'info');
  };

  const handleAddProduct = (newProduct: Product) => {
    setProducts((prev) => [newProduct, ...prev]);
    showToast(`Produto "${newProduct.nome}" cadastrado no cardápio!`);
  };

  const handleUpdateProduct = (updatedProduct: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));
    showToast(`Produto "${updatedProduct.nome}" atualizado.`);
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    showToast('Produto removido do cardápio.', 'info');
  };

  const handleToggleAdminView = () => {
    if (isAdminView) {
      setIsAdminView(false);
      return;
    }
    if (isAdminAuthenticated) {
      setIsAdminView(true);
    } else {
      setAuthMode('admin');
      setIsAuthOpen(true);
    }
  };

  const handleLogoutClient = () => {
    setUser((prev) => ({ ...prev, autenticado: false }));
    showToast('Você saiu da sua conta.', 'info');
  };

  const handleLogoutAdmin = () => {
    setIsAdminAuthenticated(false);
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
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenAuth={() => {
          setAuthMode('login');
          setIsAuthOpen(true);
        }}
        user={user}
        isAdminView={isAdminView}
        isAdminAuthenticated={isAdminAuthenticated}
        onToggleAdminView={handleToggleAdminView}
        onOpenSearchProtocol={() => setIsSearchOpen(true)}
      />

      {/* Conteúdo Principal */}
      <main className="flex-1">
        {isAdminView ? (
          <AdminDashboard
            orders={orders}
            products={products}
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
                      Escolha a massa, o recheio e a cobertura do seu bolo com preço atualizado na hora.
                      Produção sob encomenda com controle diário de vagas para garantir frescor em cada fatia.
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
                        onClick={() => setIsSearchOpen(true)}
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
                          onClick={() => setCustomizerProduct(products[0] || INITIAL_PRODUCTS[0])}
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
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2C221E]">
                    {currentCategory === 'Todos' ? 'Nosso Cardápio Completo' : currentCategory}
                  </h2>
                  <p className="text-xs text-[#8C6D58] mt-1">
                    Exibindo {filteredProducts.length}{' '}
                    {filteredProducts.length === 1 ? 'opção disponível' : 'opções disponíveis'} para encomenda
                  </p>
                </div>

                {/* Campo de Busca */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[#8C6D58] absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar bolo, doce ou torta..."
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
              </div>

              {filteredProducts.length === 0 ? (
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
                  {filteredProducts.map((product) => (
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
                      Selecione seus doces ou personalize a massa, o recheio, a cobertura e o tamanho do bolo vendo o preço na hora.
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
                      Escolha uma data com pelo menos 3 dias úteis e confira a disponibilidade da nossa cozinha (máximo 5 pedidos/dia).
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
                      Ao finalizar, você recebe seu número de protocolo e envia o resumo pronto para o nosso WhatsApp em um clique.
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
        orders={orders}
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
        onUpdateUser={(updated) => {
          setUser(updated);
          showToast('Dados do perfil atualizados com sucesso!');
        }}
        onLogout={handleLogoutClient}
        userOrders={orders.filter(
          (o) =>
            o.cliente.email.toLowerCase() === user.email.toLowerCase() ||
            o.cliente.telefone === user.telefone
        )}
      />

      <SearchProtocolModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        orders={orders}
      />

      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
        accounts={accounts}
        onLoginSuccess={(loggedUser) => {
          setUser(loggedUser);
          showToast(`Bem-vindo(a), ${loggedUser.nome.split(' ')[0]}!`);
        }}
        onRegisterAccount={(newAcc) => {
          setAccounts((prev) => [...prev, newAcc]);
          showToast('Conta criada com sucesso!');
        }}
        onAdminLoginSuccess={() => {
          setIsAdminAuthenticated(true);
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

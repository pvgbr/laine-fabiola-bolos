import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Phone,
  MapPin,
  Store,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Filter,
  Trash2,
  Plus,
  Pencil,
  BarChart3,
  UtensilsCrossed,
  LogOut,
  X,
  Sparkles,
  Database,
} from 'lucide-react';
import { AdminStats, Order, OrderStatus, Product, ProductCategory, Turno } from '../types';
import { formatYMDToBR, formatDateToYMD } from '../utils/businessRules';
import { DEFAULT_CUSTOMIZATION_OPTIONS } from '../data/mockData';

export type AdminTab = 'agenda' | 'cardapio' | 'relatorios';

interface AdminDashboardProps {
  orders: Order[];
  products: Product[];
  stats?: AdminStats | null;
  databaseEngine?: 'sqlite' | 'postgresql';
  initialTab?: AdminTab;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => Promise<void> | void;
  onDeleteOrder: (orderId: string) => Promise<void> | void;
  onAddProduct: (product: Omit<Product, 'id'>) => Promise<void> | void;
  onUpdateProduct: (product: Product) => Promise<void> | void;
  onDeleteProduct: (productId: string) => Promise<void> | void;
  onExitAdmin: () => void;
  onLogoutAdmin: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  orders,
  products,
  stats,
  databaseEngine = 'sqlite',
  initialTab = 'agenda',
  onUpdateOrderStatus,
  onDeleteOrder,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onExitAdmin,
  onLogoutAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  // Datas disponíveis nos pedidos
  const datesSummary = useMemo(() => {
    const map = new Map<string, { total: number; ativos: number }>();
    orders.forEach((o) => {
      const curr = map.get(o.dataEntrega) || { total: 0, ativos: 0 };
      curr.total += 1;
      if (o.status !== 'Cancelado') curr.ativos += 1;
      map.set(o.dataEntrega, curr);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => ({ date, ...counts }));
  }, [orders]);

  const defaultDate = useMemo(() => {
    return datesSummary[0]?.date || formatDateToYMD(new Date());
  }, [datesSummary]);

  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
  const [selectedTurnoFilter, setSelectedTurnoFilter] = useState<'Todos' | Turno>('Todos');
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);

  // Estados da aba Cardápio (CRUD de produtos)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [prodNome, setProdNome] = useState('');
  const [prodCategoria, setProdCategoria] = useState<ProductCategory>('Bolos de Festa');
  const [prodPreco, setProdPreco] = useState('90');
  const [prodDescricao, setProdDescricao] = useState('');
  const [prodImagem, setProdImagem] = useState('');
  const [prodPersonalizavel, setProdPersonalizavel] = useState(true);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);

  const pedidosDoDia = useMemo(() => {
    return orders.filter((o) => o.dataEntrega === selectedDate);
  }, [orders, selectedDate]);

  const pedidosAtivosDoDia = useMemo(() => {
    return pedidosDoDia.filter((o) => o.status !== 'Cancelado');
  }, [pedidosDoDia]);

  const pedidosExibidos = useMemo(() => {
    if (selectedTurnoFilter === 'Todos') return pedidosDoDia;
    return pedidosDoDia.filter((o) => o.turno === selectedTurnoFilter);
  }, [pedidosDoDia, selectedTurnoFilter]);

  const faturamentoDoDia = useMemo(() => {
    return pedidosAtivosDoDia.reduce((acc, o) => acc + o.valorTotal, 0);
  }, [pedidosAtivosDoDia]);

  // Métricas gerais para a aba Relatórios (usa stats do servidor quando disponível)
  const reportStats = useMemo(() => {
    if (stats) return stats;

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

    const rankingProdutos = Array.from(prodMap.values()).sort((a, b) => b.qtd - a.qtd);

    return {
      totalPedidos: orders.length,
      pedidosAtivos: ativos.length,
      faturamentoTotal,
      ticketMedio,
      porStatus,
      rankingProdutos,
      databaseEngine,
    };
  }, [orders, stats, databaseEngine]);

  const handleDayShift = (deltaDays: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + deltaDays);
    setSelectedDate(formatDateToYMD(date));
  };

  const openNewProductForm = () => {
    setEditingProduct(null);
    setProdNome('');
    setProdCategoria('Bolos de Festa');
    setProdPreco('95');
    setProdDescricao('');
    setProdImagem('https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80');
    setProdPersonalizavel(true);
    setIsProductFormOpen(true);
  };

  const openEditProductForm = (product: Product) => {
    setEditingProduct(product);
    setProdNome(product.nome);
    setProdCategoria(product.categoria);
    setProdPreco(String(product.precoBase));
    setProdDescricao(product.descricao);
    setProdImagem(product.imagem);
    setProdPersonalizavel(product.personalizavel);
    setIsProductFormOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseFloat(prodPreco.replace(',', '.')) || 0;
    if (!prodNome.trim() || parsedPrice <= 0) return;

    const customFields = prodPersonalizavel
      ? {
          massas: editingProduct?.massas || DEFAULT_CUSTOMIZATION_OPTIONS.massas,
          recheios: editingProduct?.recheios || DEFAULT_CUSTOMIZATION_OPTIONS.recheios,
          coberturas: editingProduct?.coberturas || DEFAULT_CUSTOMIZATION_OPTIONS.coberturas,
          tamanhos: editingProduct?.tamanhos || DEFAULT_CUSTOMIZATION_OPTIONS.tamanhos,
        }
      : {
          massas: undefined,
          recheios: undefined,
          coberturas: undefined,
          tamanhos: undefined,
        };

    if (editingProduct) {
      await onUpdateProduct({
        ...editingProduct,
        nome: prodNome.trim(),
        categoria: prodCategoria,
        precoBase: parsedPrice,
        descricao: prodDescricao.trim() || 'Feito artesanalmente no ateliê.',
        imagem: prodImagem.trim() || editingProduct.imagem,
        personalizavel: prodPersonalizavel,
        ...customFields,
      });
    } else {
      await onAddProduct({
        nome: prodNome.trim(),
        categoria: prodCategoria,
        precoBase: parsedPrice,
        descricao: prodDescricao.trim() || 'Feito artesanalmente no ateliê com ingredientes selecionados.',
        imagem:
          prodImagem.trim() ||
          'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
        personalizavel: prodPersonalizavel,
        ...customFields,
      });
    }

    setIsProductFormOpen(false);
    setEditingProduct(null);
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'Recebido':
        return <span className="bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-1 rounded-full text-xs font-semibold">Recebido</span>;
      case 'Em produção':
        return <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full text-xs font-semibold">Em produção</span>;
      case 'Pronto para retirada':
        return <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full text-xs font-semibold">Pronto para retirada</span>;
      case 'Entregue':
        return <span className="bg-stone-100 text-stone-700 border border-stone-200 px-2.5 py-1 rounded-full text-xs font-semibold">Entregue</span>;
      case 'Cancelado':
        return <span className="bg-rose-50 text-rose-800 border border-rose-200 px-2.5 py-1 rounded-full text-xs font-semibold">Cancelado</span>;
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F3ED] pb-16">
      {/* Topo do Painel */}
      <div className="bg-[#231A16] text-[#FAF7F2] pt-7 pb-10 px-4 sm:px-6 lg:px-8 border-b border-[#362A24] shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3D2C24] text-[#E6B17E] text-[11px] font-bold uppercase tracking-wider border border-[#523C32]">
                Painel de Gestão da Confeitaria
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-300 text-[11px] font-semibold border border-emerald-800/70">
                <Database className="w-3 h-3" />
                <span>{databaseEngine === 'postgresql' ? 'PostgreSQL Conectado' : 'Banco SQLite Ativo'}</span>
              </div>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              {activeTab === 'agenda' && 'Agenda Diária de Produção'}
              {activeTab === 'cardapio' && 'Gestão do Cardápio'}
              {activeTab === 'relatorios' && 'Resumo e Indicadores'}
            </h1>
            <p className="text-xs text-[#A8988D] mt-1">
              Organização das encomendas diárias, receitas da cozinha, catálogo de produtos e resultados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onExitAdmin}
              className="px-4 py-2 bg-[#362A24] hover:bg-[#47372F] border border-[#523C32] rounded-xl text-xs font-bold text-[#FAF7F2] transition-colors"
            >
              Voltar ao Cardápio
            </button>
            <button
              onClick={onLogoutAdmin}
              className="px-3.5 py-2 bg-transparent hover:bg-[#362A24] border border-[#523C32] rounded-xl text-xs font-semibold text-[#D4C3B8] transition-colors flex items-center gap-1.5"
              title="Encerrar sessão administrativa"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>

        {/* Abas de Navegação do Painel */}
        <div className="max-w-7xl mx-auto mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('agenda')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'agenda'
                ? 'bg-[#A8532B] text-white shadow-xs'
                : 'bg-[#362A24]/70 text-[#D4C3B8] hover:bg-[#3D2C24]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Agenda Diária</span>
          </button>
          <button
            onClick={() => setActiveTab('cardapio')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'cardapio'
                ? 'bg-[#A8532B] text-white shadow-xs'
                : 'bg-[#362A24]/70 text-[#D4C3B8] hover:bg-[#3D2C24]'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Cardápio ({products.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('relatorios')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'relatorios'
                ? 'bg-[#A8532B] text-white shadow-xs'
                : 'bg-[#362A24]/70 text-[#D4C3B8] hover:bg-[#3D2C24]'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Relatórios</span>
          </button>
        </div>
      </div>

      {/* CONTEÚDO ABA 1: AGENDA DIÁRIA */}
      {activeTab === 'agenda' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-5">
          {/* 1. Métricas do Dia */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
            <div className="bg-white p-5 rounded-2xl border border-[#EADFCF] shadow-xs flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  pedidosAtivosDoDia.length >= 5
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] block">
                  Vagas do Dia
                </span>
                <div className="flex items-baseline gap-1">
                  <span className="font-serif text-2xl font-bold text-[#2C221E]">
                    {pedidosAtivosDoDia.length} / 5
                  </span>
                  <span className="text-xs text-[#7A695F]">pedidos</span>
                </div>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    pedidosAtivosDoDia.length >= 5
                      ? 'bg-rose-100/70 text-rose-800'
                      : 'bg-emerald-100/70 text-emerald-800'
                  }`}
                >
                  {pedidosAtivosDoDia.length >= 5 ? 'Dia Lotado' : `${5 - pedidosAtivosDoDia.length} vagas livres`}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#EADFCF] shadow-xs flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#A8532B] flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] block">
                  Faturamento Previsto
                </span>
                <span className="font-serif text-2xl font-bold text-[#2C221E] block">
                  R$ {faturamentoDoDia.toFixed(2).replace('.', ',')}
                </span>
                <span className="text-[10px] text-[#7A695F]">Total das encomendas ativas</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#EADFCF] shadow-xs flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-700 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] block">
                  Em Produção
                </span>
                <span className="font-serif text-2xl font-bold text-[#2C221E] block">
                  {pedidosDoDia.filter((p) => p.status === 'Em produção').length}
                </span>
                <span className="text-[10px] text-orange-800 font-medium">Na bancada / forno</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#EADFCF] shadow-xs flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] block">
                  Prontos para Retirada
                </span>
                <span className="font-serif text-2xl font-bold text-[#2C221E] block">
                  {pedidosDoDia.filter((p) => p.status === 'Pronto para retirada').length}
                </span>
                <span className="text-[10px] text-teal-800 font-medium">Aguardando cliente</span>
              </div>
            </div>
          </div>

          {/* 2. Barra de Navegação de Datas e Filtros */}
          <div className="bg-white p-4 rounded-2xl border border-[#EADFCF] shadow-xs mb-6 space-y-3">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 w-full md:w-auto">
                <button
                  onClick={() => handleDayShift(-1)}
                  className="p-2 border border-[#EADFCF] rounded-xl hover:bg-[#FAF7F2] transition-colors"
                  title="Dia anterior"
                >
                  <ChevronLeft className="w-4 h-4 text-[#6E5D53]" />
                </button>

                <div className="flex items-center gap-2 border border-[#EADFCF] rounded-xl px-3 py-1.5 bg-[#FAF7F2]">
                  <Calendar className="w-4 h-4 text-[#A8532B]" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-transparent text-xs font-bold text-[#2C221E] outline-hidden cursor-pointer"
                  />
                </div>

                <button
                  onClick={() => handleDayShift(1)}
                  className="p-2 border border-[#EADFCF] rounded-xl hover:bg-[#FAF7F2] transition-colors"
                  title="Próximo dia"
                >
                  <ChevronRight className="w-4 h-4 text-[#6E5D53]" />
                </button>

                <button
                  onClick={() => setSelectedDate(formatDateToYMD(new Date()))}
                  className="px-3 py-1.5 text-xs font-bold text-[#A8532B] bg-[#FAF2EB] hover:bg-[#F4E3D4] rounded-xl border border-[#EADFCF] transition-colors"
                >
                  Hoje
                </button>
              </div>

              <div className="flex items-center gap-1.5 w-full md:w-auto justify-end">
                <Filter className="w-3.5 h-3.5 text-[#8C6D58] mr-1 hidden sm:inline" />
                {(['Todos', 'Manhã (09h às 12h)', 'Tarde (14h às 18h)'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedTurnoFilter(t)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      selectedTurnoFilter === t
                        ? 'bg-[#2C221E] text-white font-bold'
                        : 'bg-[#FAF7F2] text-[#6E5D53] hover:bg-[#F2EAE0]'
                    }`}
                  >
                    {t === 'Todos' ? 'Todos os Turnos' : t.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            {datesSummary.length > 0 && (
              <div className="pt-3 border-t border-[#F2EAE0] flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C6D58]">
                  Datas com pedidos:
                </span>
                {datesSummary.map((d) => (
                  <button
                    key={d.date}
                    onClick={() => setSelectedDate(d.date)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      selectedDate === d.date
                        ? 'bg-[#A8532B] text-white border-[#8C3F1B]'
                        : 'bg-[#FAF7F2] text-[#2C221E] border-[#EADFCF] hover:border-[#A8532B]'
                    }`}
                  >
                    <span>{formatYMDToBR(d.date)}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        selectedDate === d.date
                          ? 'bg-white/20 text-white'
                          : d.ativos >= 5
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {d.ativos}/5
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 3. Lista de Encomendas da Agenda */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#2C221E]">
                Encomendas para {formatYMDToBR(selectedDate)}
                <span className="text-xs font-normal text-[#8C6D58] ml-2">
                  ({pedidosExibidos.length} {pedidosExibidos.length === 1 ? 'encomenda' : 'encomendas'})
                </span>
              </h2>
            </div>

            {pedidosExibidos.length === 0 ? (
              <div className="bg-white p-12 rounded-2xl border border-dashed border-[#D8BEA7] text-center text-[#8C6D58]">
                <Calendar className="w-10 h-10 mx-auto text-[#D8BEA7] mb-2.5" />
                <p className="text-sm font-bold text-[#2C221E]">
                  Nenhuma encomenda agendada para este dia.
                </p>
                <p className="text-xs text-[#7A695F] mt-1">
                  Clique em uma das datas acima ou navegue pelo calendário para visualizar os pedidos.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {pedidosExibidos.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-[#EADFCF] shadow-xs p-5"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[#F2EAE0]">
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#FAF2EB] text-[#A8532B] border border-[#E8D4C3] flex items-center justify-center font-mono text-xs font-bold shrink-0">
                          #{order.id.slice(-4)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-[#2C221E]">{order.id}</span>
                            {getStatusBadge(order.status)}
                            <span className="text-[11px] text-[#6E5D53] bg-[#FAF7F2] px-2 py-0.5 rounded-full border border-[#EADFCF] flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#A8532B]" /> {order.turno}
                            </span>
                          </div>

                          <h3 className="text-sm font-bold text-[#2C221E] mt-1">
                            {order.cliente.nome}
                          </h3>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E5D53] mt-1">
                            <a
                              href={`https://wa.me/55${order.cliente.telefone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                            >
                              <Phone className="w-3.5 h-3.5" /> {order.cliente.telefone}
                            </a>
                            <span className="text-[#D8BEA7]">•</span>
                            <span className="flex items-center gap-1">
                              {order.cliente.retiradaNaLoja ? (
                                <>
                                  <Store className="w-3.5 h-3.5 text-[#A8532B]" />
                                  <span>Retirada no Ateliê</span>
                                </>
                              ) : (
                                <>
                                  <MapPin className="w-3.5 h-3.5 text-[#A8532B]" />
                                  <span>{order.cliente.endereco}</span>
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-[#8C6D58] block lg:text-right">
                            Valor Total
                          </span>
                          <span className="font-serif text-xl font-bold text-[#2C221E]">
                            R$ {order.valorTotal.toFixed(2).replace('.', ',')}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-xs font-medium text-[#7A695F]">Status:</label>
                          <select
                            value={order.status}
                            onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                            className="text-xs font-semibold p-2 rounded-xl border border-[#EADFCF] bg-[#FAF7F2] focus:border-[#A8532B] outline-hidden cursor-pointer"
                          >
                            <option value="Recebido">Recebido</option>
                            <option value="Em produção">Em produção</option>
                            <option value="Pronto para retirada">Pronto para retirada</option>
                            <option value="Entregue">Entregue</option>
                            <option value="Cancelado">Cancelado</option>
                          </select>

                          {confirmDeleteOrderId === order.id ? (
                            <div className="flex items-center gap-1 bg-rose-50 px-2 py-1 rounded-xl border border-rose-200">
                              <button
                                onClick={() => {
                                  onDeleteOrder(order.id);
                                  setConfirmDeleteOrderId(null);
                                }}
                                className="text-[11px] font-bold text-rose-700 hover:underline"
                              >
                                Confirmar
                              </button>
                              <button
                                onClick={() => setConfirmDeleteOrderId(null)}
                                className="text-[11px] text-[#6E5D53] hover:text-[#2C221E] ml-1"
                              >
                                Não
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteOrderId(order.id)}
                              title="Remover encomenda"
                              className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Ficha Técnica dos Itens */}
                    <div className="mt-3.5 pt-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] block mb-2">
                        Ficha de Preparo para a Cozinha:
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {order.itens.map((item) => (
                          <div
                            key={item.id}
                            className="p-3 bg-[#FAF7F2] rounded-xl border border-[#EADFCF] text-xs text-[#2C221E]"
                          >
                            <div className="flex items-center justify-between font-bold mb-1">
                              <span>{item.quantidade}x {item.produto.nome}</span>
                              <span className="text-[#A8532B] font-serif">
                                R$ {(item.precoUnitario * item.quantidade).toFixed(2).replace('.', ',')}
                              </span>
                            </div>

                            {item.personalizacao ? (
                              <div className="space-y-0.5 text-[11px] text-[#6E5D53] bg-white p-2 rounded-lg border border-[#EADFCF]">
                                <p>🎂 <strong>Massa:</strong> {item.personalizacao.massa.nome}</p>
                                <p>🍓 <strong>Recheio:</strong> {item.personalizacao.recheio.nome}</p>
                                <p>✨ <strong>Cobertura:</strong> {item.personalizacao.cobertura.nome}</p>
                                <p>⚖️ <strong>Tamanho:</strong> {item.personalizacao.tamanho.nome} ({item.personalizacao.tamanho.fatias})</p>
                                {item.personalizacao.observacao && (
                                  <p className="text-[#A8532B] font-medium bg-[#FAF2EB] p-1.5 rounded mt-1">
                                    📝 "{item.personalizacao.observacao}"
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="text-[11px] text-[#8C6D58]">Item tradicional do cardápio</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTEÚDO ABA 2: GESTÃO DO CARDÁPIO (CRUD) */}
      {activeTab === 'cardapio' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-5 space-y-5">
          <div className="bg-white p-5 rounded-2xl border border-[#EADFCF] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#2C221E]">Produtos do Cardápio</h2>
              <p className="text-xs text-[#7A695F] mt-0.5">
                Adicione, edite preços ou remova itens exibidos na loja virtual.
              </p>
            </div>
            <button
              onClick={openNewProductForm}
              className="px-4 py-2.5 bg-[#A8532B] hover:bg-[#8F431E] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Produto</span>
            </button>
          </div>

          {isProductFormOpen && (
            <form
              onSubmit={handleSaveProduct}
              className="bg-white p-6 rounded-2xl border border-[#A8532B]/40 shadow-md space-y-4 animate-fade-in"
            >
              <div className="flex items-center justify-between border-b border-[#EADFCF] pb-3">
                <h3 className="font-serif text-lg font-bold text-[#2C221E]">
                  {editingProduct ? `Editar: ${editingProduct.nome}` : 'Cadastrar Novo Produto'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsProductFormOpen(false)}
                  className="p-1.5 text-stone-400 hover:text-[#2C221E] rounded-full"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#2C221E] block mb-1">Nome do Produto *</label>
                  <input
                    type="text"
                    value={prodNome}
                    onChange={(e) => setProdNome(e.target.value)}
                    placeholder="Ex: Bolo Pistache com Framboesa"
                    required
                    className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-[#FAF7F2] text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#2C221E] block mb-1">Categoria *</label>
                  <select
                    value={prodCategoria}
                    onChange={(e) => setProdCategoria(e.target.value as ProductCategory)}
                    className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-[#FAF7F2] text-xs outline-hidden focus:border-[#A8532B]"
                  >
                    <option value="Bolos de Festa">Bolos de Festa</option>
                    <option value="Doces Finos">Doces Finos</option>
                    <option value="Tortas">Tortas</option>
                    <option value="Kits Festa">Kits Festa</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#2C221E] block mb-1">Preço Base (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={prodPreco}
                    onChange={(e) => setProdPreco(e.target.value)}
                    required
                    className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-[#FAF7F2] text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#2C221E] block mb-1">Descrição</label>
                  <input
                    type="text"
                    value={prodDescricao}
                    onChange={(e) => setProdDescricao(e.target.value)}
                    placeholder="Descrição curta dos ingredientes e acabamento"
                    className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-[#FAF7F2] text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#2C221E] block mb-1">URL da Imagem</label>
                  <input
                    type="url"
                    value={prodImagem}
                    onChange={(e) => setProdImagem(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-[#FAF7F2] text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[#2C221E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodPersonalizavel}
                    onChange={(e) => setProdPersonalizavel(e.target.checked)}
                    className="rounded text-[#A8532B] w-4 h-4"
                  />
                  <span>Permitir personalização de massa, recheio, cobertura e tamanho</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsProductFormOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-[#6E5D53] hover:bg-[#F2EAE0] rounded-xl"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#A8532B] hover:bg-[#8F431E] text-white text-xs font-bold rounded-xl shadow-xs"
                  >
                    {editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map((prod) => (
              <div
                key={prod.id}
                className="bg-white p-4 rounded-2xl border border-[#EADFCF] shadow-xs flex items-center gap-4"
              >
                <img
                  src={prod.imagem}
                  alt={prod.nome}
                  className="w-20 h-20 rounded-xl object-cover border border-[#EADFCF] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] bg-[#FAF7F2] px-2 py-0.5 rounded-full border border-[#EADFCF]">
                      {prod.categoria}
                    </span>
                    {prod.personalizavel && (
                      <span className="text-[10px] font-bold text-[#A8532B] bg-[#FAF2EB] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5" /> Personalizável
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif text-base font-bold text-[#2C221E] truncate mt-1">
                    {prod.nome}
                  </h3>
                  <p className="text-xs font-bold text-[#A8532B] mt-0.5">
                    R$ {prod.precoBase.toFixed(2).replace('.', ',')}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => openEditProductForm(prod)}
                    title="Editar produto"
                    className="p-2 text-[#6E5D53] hover:text-[#A8532B] hover:bg-[#FAF2EB] rounded-xl transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>

                  {confirmDeleteProdId === prod.id ? (
                    <div className="flex items-center gap-1 bg-rose-50 px-2 py-1 rounded-xl border border-rose-200">
                      <button
                        onClick={() => {
                          onDeleteProduct(prod.id);
                          setConfirmDeleteProdId(null);
                        }}
                        className="text-[11px] font-bold text-rose-700"
                      >
                        Excluir
                      </button>
                      <button
                        onClick={() => setConfirmDeleteProdId(null)}
                        className="text-[11px] text-[#6E5D53] ml-1"
                      >
                        Não
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteProdId(prod.id)}
                      title="Excluir produto"
                      className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTEÚDO ABA 3: RELATÓRIOS E VISÃO GERAL */}
      {activeTab === 'relatorios' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-5 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-[#EADFCF] shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] block">
                Total de Encomendas Ativas
              </span>
              <span className="font-serif text-3xl font-bold text-[#2C221E] mt-1 block">
                {reportStats.pedidosAtivos}
              </span>
              <span className="text-xs text-[#7A695F]">
                De {reportStats.totalPedidos} pedidos registrados no histórico
              </span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-[#EADFCF] shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] block">
                Faturamento Acumulado
              </span>
              <span className="font-serif text-3xl font-bold text-[#A8532B] mt-1 block">
                R$ {reportStats.faturamentoTotal.toFixed(2).replace('.', ',')}
              </span>
              <span className="text-xs text-[#7A695F]">Considerando encomendas não canceladas</span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-[#EADFCF] shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D58] block">
                Ticket Médio por Pedido
              </span>
              <span className="font-serif text-3xl font-bold text-[#2C221E] mt-1 block">
                R$ {reportStats.ticketMedio.toFixed(2).replace('.', ',')}
              </span>
              <span className="text-xs text-[#7A695F]">Valor médio das encomendas do ateliê</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-[#EADFCF] shadow-xs">
              <h3 className="font-serif text-lg font-bold text-[#2C221E] mb-4">
                Distribuição por Status de Produção
              </h3>
              <div className="space-y-3.5">
                {reportStats.porStatus.map((item) => {
                  const pct =
                    reportStats.totalPedidos > 0
                      ? Math.round((item.count / reportStats.totalPedidos) * 100)
                      : 0;
                  return (
                    <div key={item.status}>
                      <div className="flex justify-between text-xs font-semibold text-[#2C221E] mb-1">
                        <span>{item.status}</span>
                        <span className="text-[#8C6D58]">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-[#FAF7F2] rounded-full overflow-hidden border border-[#EADFCF]">
                        <div
                          className="h-full bg-[#A8532B] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#EADFCF] shadow-xs">
              <h3 className="font-serif text-lg font-bold text-[#2C221E] mb-4">
                Itens Mais Encomendados
              </h3>
              <div className="space-y-3">
                {reportStats.rankingProdutos.map((prod, index) => (
                  <div
                    key={prod.nome}
                    className="p-3 bg-[#FAF7F2] rounded-xl border border-[#EADFCF] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[#A8532B] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {index + 1}º
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#2C221E] truncate">{prod.nome}</p>
                        <p className="text-[11px] text-[#7A695F]">{prod.qtd} unidade(s) vendida(s)</p>
                      </div>
                    </div>
                    <span className="font-serif text-sm font-bold text-[#A8532B] shrink-0">
                      R$ {prod.receita.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { X, Search, AlertCircle, Package, MessageSquare, LogIn, User } from 'lucide-react';
import { Order, OrderStatus, UserSession } from '../types';
import { formatYMDToBR, gerarLinkWhatsApp } from '../utils/businessRules';
import { api } from '../services/api';

interface SearchProtocolModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserSession;
  userOrders: Order[];
  onOpenAuth: () => void;
}

export const SearchProtocolModal: React.FC<SearchProtocolModalProps> = ({
  isOpen,
  onClose,
  user,
  userOrders,
  onOpenAuth,
}) => {
  const [protocolo, setProtocolo] = useState('');
  const [resultado, setResultado] = useState<Order | null>(null);
  const [buscou, setBuscou] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erroBusca, setErroBusca] = useState('');

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = protocolo.trim();
    if (!query) return;

    setLoading(true);
    setErroBusca('');
    setResultado(null);

    try {
      const order = await api.getOrderByProtocol(query);
      setResultado(order);
    } catch (err) {
      setErroBusca(err instanceof Error ? err.message : 'Nenhuma encomenda encontrada com este protocolo.');
    } finally {
      setBuscou(true);
      setLoading(false);
    }
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'Recebido':
        return <span className="bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">Recebido</span>;
      case 'Em produção':
        return <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">Em produção</span>;
      case 'Pronto para retirada':
        return <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">Pronto para retirada</span>;
      case 'Entregue':
        return <span className="bg-stone-100 text-stone-700 border border-stone-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">Entregue</span>;
      case 'Cancelado':
        return <span className="bg-rose-50 text-rose-800 border border-rose-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">Cancelado</span>;
    }
  };

  const renderOrderCard = (ord: Order) => (
    <div key={ord.id} className="p-4 bg-white rounded-xl border border-[#EADFCF] space-y-3 shadow-2xs">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="font-mono text-xs font-bold text-[#2C221E] bg-[#FAF7F2] px-2.5 py-1 rounded-lg border border-[#EADFCF]">
          {ord.id}
        </span>
        {getStatusBadge(ord.status)}
      </div>

      <div className="text-xs text-[#6E5D53] space-y-1">
        <p>👤 <strong>Cliente:</strong> {ord.cliente.nome}</p>
        <p>📅 <strong>Entrega:</strong> {formatYMDToBR(ord.dataEntrega)} ({ord.turno})</p>
        <p>📍 <strong>Recebimento:</strong> {ord.cliente.retiradaNaLoja ? 'Retirada no Ateliê' : ord.cliente.endereco}</p>
      </div>

      <div className="pt-2 border-t border-[#F2EAE0]">
        <p className="text-[11px] font-bold text-[#8C6D58] uppercase mb-1.5">Itens da Encomenda:</p>
        <div className="space-y-1.5">
          {ord.itens.map((i) => (
            <div key={i.id} className="text-xs text-[#2C221E] bg-[#FAF7F2] p-2.5 rounded-lg border border-[#EADFCF]">
              <div className="font-bold flex justify-between">
                <span>{i.quantidade}x {i.produto.nome}</span>
                <span className="text-[#A8532B]">R$ {(i.precoUnitario * i.quantidade).toFixed(2).replace('.', ',')}</span>
              </div>
              {i.personalizacao && (
                <div className="text-[11px] text-[#6E5D53] mt-1 space-y-0.5">
                  <p>• Massa: {i.personalizacao.massa.nome} | Recheio: {i.personalizacao.recheio.nome}</p>
                  <p>• Cobertura: {i.personalizacao.cobertura.nome} | Tamanho: {i.personalizacao.tamanho.nome}</p>
                  {i.personalizacao.observacao && (
                    <p className="text-[#A8532B] italic">• Obs: "{i.personalizacao.observacao}"</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-[#F2EAE0] flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] text-[#8C6D58] font-bold uppercase block">Valor Total</span>
          <span className="font-serif text-lg font-bold text-[#2C221E]">
            R$ {ord.valorTotal.toFixed(2).replace('.', ',')}
          </span>
        </div>

        <a
          href={gerarLinkWhatsApp(ord)}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>WhatsApp</span>
        </a>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#EADFCF] overflow-hidden">
        {/* Cabeçalho */}
        <div className="p-5 bg-white border-b border-[#EADFCF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#A8532B] text-white flex items-center justify-center shadow-xs">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#2C221E]">
                Acompanhar Minhas Encomendas
              </h2>
              <p className="text-xs text-[#7A695F]">
                {user.autenticado
                  ? `Exibindo automaticamente os pedidos de ${user.nome}`
                  : 'Consulte seus pedidos fazendo login ou pelo código de protocolo'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-[#2C221E] hover:bg-[#F2EAE0] rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* 1. Lista automática de encomendas quando o usuário está logado */}
          {user.autenticado ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#A8532B]" />
                  <span>Suas Encomendas ({userOrders.length})</span>
                </h3>
                <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Conta Conectada
                </span>
              </div>

              {userOrders.length === 0 ? (
                <div className="p-6 bg-white rounded-xl border border-dashed border-[#D8BEA7] text-center text-xs text-[#8C6D58]">
                  Você ainda não possui encomendas registradas nesta conta.
                </div>
              ) : (
                <div className="space-y-3">
                  {userOrders.map((ord) => renderOrderCard(ord))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 bg-white rounded-xl border border-[#EADFCF] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-xs text-[#6E5D53]">
                <p className="font-bold text-[#2C221E]">Já fez seu pedido ou tem uma conta?</p>
                <p className="mt-0.5">
                  Entre na sua conta para ver todas as suas encomendas automaticamente sem digitar o código.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-3.5 py-2 bg-[#A8532B] hover:bg-[#8F431E] text-white font-bold text-xs rounded-xl shrink-0 flex items-center gap-1.5 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar</span>
              </button>
            </div>
          )}

          {/* 2. Busca avulsa por protocolo */}
          <div className={user.autenticado ? 'pt-4 border-t border-[#EADFCF]' : ''}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] mb-2 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#A8532B]" />
              <span>{user.autenticado ? 'Consultar outro pedido por protocolo' : 'Buscar por Código de Protocolo'}</span>
            </h3>

            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                value={protocolo}
                onChange={(e) => setProtocolo(e.target.value)}
                placeholder="Ex: #LF-2026-1011"
                className="flex-1 p-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs font-mono uppercase focus:border-[#A8532B] outline-hidden"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 bg-[#2C221E] hover:bg-[#3D302A] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                {loading ? 'Buscando...' : 'Buscar'}
              </button>
            </form>

            {buscou && (
              <div className="mt-3">
                {resultado ? (
                  renderOrderCard(resultado)
                ) : (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-800">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{erroBusca || 'Nenhuma encomenda encontrada com este protocolo.'}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

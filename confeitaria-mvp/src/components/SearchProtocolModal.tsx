import React, { useState } from 'react';
import { X, Search, AlertCircle } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { formatYMDToBR } from '../utils/businessRules';
import { api } from '../services/api';

interface SearchProtocolModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchProtocolModal: React.FC<SearchProtocolModalProps> = ({ isOpen, onClose }) => {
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] rounded-2xl max-w-lg w-full shadow-2xl border border-[#EADFCF] overflow-hidden p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#EADFCF]">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-[#A8532B]" />
            <h2 className="font-serif text-lg font-bold text-[#2C221E]">
              Consultar Status da Encomenda
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-[#2C221E] hover:bg-[#F2EAE0] rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="mt-4 flex gap-2">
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
            className="px-4 py-2.5 bg-[#A8532B] hover:bg-[#8F431E] disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
          >
            {loading ? 'Buscando...' : 'Buscar'}
          </button>
        </form>

        {buscou && (
          <div className="mt-4">
            {resultado ? (
              <div className="p-4 bg-white rounded-xl border border-[#EADFCF] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#2C221E] bg-[#FAF7F2] px-2 py-0.5 rounded border border-[#EADFCF]">
                    {resultado.id}
                  </span>
                  {getStatusBadge(resultado.status)}
                </div>

                <div className="text-xs text-[#6E5D53] space-y-1">
                  <p>👤 <strong>Cliente:</strong> {resultado.cliente.nome}</p>
                  <p>📅 <strong>Entrega:</strong> {formatYMDToBR(resultado.dataEntrega)} ({resultado.turno})</p>
                  <p>📍 <strong>Local:</strong> {resultado.cliente.retiradaNaLoja ? 'Retirada no Ateliê' : resultado.cliente.endereco}</p>
                </div>

                <div className="pt-2 border-t border-[#F2EAE0]">
                  <p className="text-[11px] font-bold text-[#8C6D58] uppercase mb-1">Itens:</p>
                  <ul className="text-xs text-[#6E5D53] space-y-0.5">
                    {resultado.itens.map((i) => (
                      <li key={i.id} className="list-disc ml-4">
                        {i.quantidade}x {i.produto.nome}
                        {i.personalizacao && ` (${i.personalizacao.recheio.nome}, ${i.personalizacao.tamanho.nome})`}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-[#F2EAE0] flex justify-between items-center">
                  <span className="text-xs text-[#8C6D58] font-bold">Total:</span>
                  <span className="font-serif text-lg font-bold text-[#2C221E]">
                    R$ {resultado.valorTotal.toFixed(2).replace('.', ',')}
                  </span>
                </div>
              </div>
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
  );
};

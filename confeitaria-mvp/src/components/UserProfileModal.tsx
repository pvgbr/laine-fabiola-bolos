import React, { useState, useEffect } from 'react';
import { X, User, Phone, Mail, MapPin, Save, Package, CheckCircle2, LogOut } from 'lucide-react';
import { UserSession, Order, OrderStatus } from '../types';
import { formatYMDToBR } from '../utils/businessRules';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserSession;
  onUpdateUser: (updatedUser: UserSession) => Promise<void> | void;
  onLogout: () => void;
  userOrders: Order[];
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onUpdateUser,
  onLogout,
  userOrders,
}) => {
  const [nome, setNome] = useState(user.nome);
  const [email, setEmail] = useState(user.email);
  const [telefone, setTelefone] = useState(user.telefone);
  const [endereco, setEndereco] = useState(user.endereco);
  const [salvoComSucesso, setSalvoComSucesso] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNome(user.nome);
      setEmail(user.email);
      setTelefone(user.telefone);
      setEndereco(user.endereco);
      setSalvoComSucesso(false);
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateUser({
      ...user,
      nome: nome.trim(),
      email: email.trim(),
      telefone: telefone.trim(),
      endereco: endereco.trim(),
    });
    setSalvoComSucesso(true);
    setTimeout(() => setSalvoComSucesso(false), 2500);
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'Recebido':
        return <span className="bg-sky-50 text-sky-800 border border-sky-200 px-2 py-0.5 rounded-full text-[10px] font-semibold">Recebido</span>;
      case 'Em produção':
        return <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full text-[10px] font-semibold">Em produção</span>;
      case 'Pronto para retirada':
        return <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-semibold">Pronto para retirada</span>;
      case 'Entregue':
        return <span className="bg-stone-100 text-stone-700 border border-stone-200 px-2 py-0.5 rounded-full text-[10px] font-semibold">Entregue</span>;
      case 'Cancelado':
        return <span className="bg-rose-50 text-rose-800 border border-rose-200 px-2 py-0.5 rounded-full text-[10px] font-semibold">Cancelado</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#EADFCF] overflow-hidden">
        {/* Cabeçalho */}
        <div className="p-5 sm:p-6 bg-white border-b border-[#EADFCF] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#A8532B] text-white rounded-xl flex items-center justify-center shadow-xs">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-[#2C221E]">Meu Perfil</h2>
              <p className="text-xs text-[#7A695F]">Dados pessoais e histórico de encomendas</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-[#2C221E] hover:bg-[#F2EAE0] rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo com rolagem */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 divide-y divide-[#EADFCF]">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D53]">
                1. Informações de Contato
              </h3>
              {salvoComSucesso && (
                <span className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Salvo com sucesso!
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">Nome Completo</label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">WhatsApp / Telefone</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">E-mail</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">Endereço Padrão</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={endereco}
                    onChange={(e) => setEndereco(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="px-4 py-2 bg-[#A8532B] hover:bg-[#8F431E] text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Salvar Alterações</span>
              </button>
            </div>
          </form>

          {/* Histórico de Encomendas */}
          <div className="pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] mb-3 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-[#A8532B]" />
              <span>2. Minhas Encomendas</span>
            </h3>

            {userOrders.length === 0 ? (
              <div className="p-6 bg-white rounded-xl border border-dashed border-[#D8BEA7] text-center text-[#8C6D58] text-xs">
                Você ainda não realizou nenhuma encomenda cadastrada.
              </div>
            ) : (
              <div className="space-y-2.5">
                {userOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3.5 bg-white rounded-xl border border-[#EADFCF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#2C221E] bg-[#FAF7F2] px-2 py-0.5 rounded border border-[#EADFCF]">
                          {ord.id}
                        </span>
                        {getStatusBadge(ord.status)}
                      </div>

                      <div className="mt-2 text-xs text-[#6E5D53] space-y-0.5">
                        <p>
                          📅 <strong>Entrega:</strong> {formatYMDToBR(ord.dataEntrega)} ({ord.turno})
                        </p>
                        <p>
                          🍰 <strong>Itens:</strong> {ord.itens.map((i) => `${i.quantidade}x ${i.produto.nome}`).join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right sm:border-l sm:pl-4 sm:border-[#EADFCF]">
                      <span className="text-[10px] uppercase font-bold text-[#8C6D58] block">Total</span>
                      <span className="font-serif text-lg font-bold text-[#2C221E]">
                        R$ {ord.valorTotal.toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Rodapé */}
        <div className="p-3.5 bg-white border-t border-[#EADFCF] flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair da conta</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-[#6E5D53] hover:text-[#2C221E] rounded-lg transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

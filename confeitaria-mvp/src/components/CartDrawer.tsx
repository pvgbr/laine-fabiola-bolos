import React, { useState, useMemo, useEffect } from 'react';
import { X, Trash2, Calendar, AlertTriangle, CheckCircle2, ShieldCheck, MapPin, Store } from 'lucide-react';
import { CartItem, Order, CustomerData, Turno } from '../types';
import {
  calcularDataMinimaAntecedencia,
  formatDateToYMD,
  formatYMDToBR,
  verificarDisponibilidadeData,
} from '../utils/businessRules';
import { api } from '../services/api';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  orders: Order[];
  onConfirmOrder: (orderData: {
    dataEntrega: string;
    turno: Turno;
    cliente: CustomerData;
    consentimentoLGPD: boolean;
  }) => Promise<void>;
  initialCustomerData?: CustomerData;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  orders,
  onConfirmOrder,
  initialCustomerData,
}) => {
  const dataMinimaValida = useMemo(() => {
    return formatDateToYMD(calcularDataMinimaAntecedencia(3));
  }, []);

  const dataSugeridaLotada = useMemo(() => {
    return formatDateToYMD(calcularDataMinimaAntecedencia(5));
  }, []);

  const [dataEntrega, setDataEntrega] = useState<string>(dataMinimaValida);
  const [turno, setTurno] = useState<Turno>('Tarde (14h às 18h)');
  const [retiradaNaLoja, setRetiradaNaLoja] = useState<boolean>(true);

  const [nome, setNome] = useState(initialCustomerData?.nome || '');
  const [telefone, setTelefone] = useState(initialCustomerData?.telefone || '');
  const [email, setEmail] = useState(initialCustomerData?.email || '');
  const [endereco, setEndereco] = useState(initialCustomerData?.endereco || '');
  const [consentimentoLGPD, setConsentimentoLGPD] = useState<boolean>(false);
  const [erroFormulario, setErroFormulario] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [serverAvailability, setServerAvailability] = useState<{
    disponivel: boolean;
    pedidosAtivos: number;
    limiteMaximo: number;
    motivo?: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen && initialCustomerData) {
      setNome(initialCustomerData.nome || '');
      setTelefone(initialCustomerData.telefone || '');
      setEmail(initialCustomerData.email || '');
      setEndereco(initialCustomerData.endereco || '');
    }
  }, [isOpen, initialCustomerData]);

  useEffect(() => {
    if (!dataEntrega || dataEntrega < dataMinimaValida) {
      setDataEntrega(dataMinimaValida);
    }
  }, [dataMinimaValida, dataEntrega]);

  useEffect(() => {
    if (!isOpen || !dataEntrega) return;
    let active = true;
    api
      .checkAvailability(dataEntrega)
      .then((res) => {
        if (active) setServerAvailability(res);
      })
      .catch(() => {
        if (active) setServerAvailability(null);
      });
    return () => {
      active = false;
    };
  }, [isOpen, dataEntrega, orders.length]);

  const validacaoData = useMemo(() => {
    return serverAvailability || verificarDisponibilidadeData(dataEntrega, orders);
  }, [serverAvailability, dataEntrega, orders]);

  const valorTotal = useMemo(() => {
    return items.reduce((acc, item) => acc + item.precoUnitario * item.quantidade, 0);
  }, [items]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroFormulario('');

    if (items.length === 0) {
      setErroFormulario('Seu carrinho está vazio.');
      return;
    }

    if (!validacaoData.disponivel) {
      setErroFormulario(validacaoData.motivo || 'Data de entrega inválida.');
      return;
    }

    if (!nome.trim() || !telefone.trim() || !email.trim()) {
      setErroFormulario('Por favor, preencha todos os campos obrigatórios de contato.');
      return;
    }

    if (!retiradaNaLoja && !endereco.trim()) {
      setErroFormulario('Por favor, informe o endereço de entrega ou escolha a retirada no ateliê.');
      return;
    }

    if (!consentimentoLGPD) {
      setErroFormulario('Por favor, confirme a autorização dos dados de contato para envio do pedido.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmOrder({
        dataEntrega,
        turno,
        cliente: {
          nome: nome.trim(),
          telefone: telefone.trim(),
          email: email.trim(),
          endereco: retiradaNaLoja ? 'Retirada no Ateliê (Rua Cel. Rennó, 142 - Centro)' : endereco.trim(),
          retiradaNaLoja,
        },
        consentimentoLGPD,
      });
    } catch (err) {
      setErroFormulario(err instanceof Error ? err.message : 'Não foi possível confirmar a encomenda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-900/50 backdrop-blur-xs flex justify-end animate-fade-in">
      <div className="w-full max-w-xl bg-[#FAF7F2] h-full shadow-2xl flex flex-col border-l border-[#EADFCF]">
        {/* Cabeçalho */}
        <div className="p-5 border-b border-[#EADFCF] flex items-center justify-between bg-white">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#2C221E]">
              Minha Encomenda
            </h2>
            <p className="text-xs text-[#8C6D58]">
              {items.length} {items.length === 1 ? 'item selecionado' : 'itens selecionados'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-[#2C221E] hover:bg-[#F2EAE0] rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário com rolagem */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-6">
          {erroFormulario && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{erroFormulario}</span>
            </div>
          )}

          {/* 1. Itens do Carrinho */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] mb-3">
              1. Itens Escolhidos
            </h3>

            {items.length === 0 ? (
              <div className="py-8 text-center text-[#8C6D58] bg-white rounded-xl border border-dashed border-[#D8BEA7]">
                <p className="text-sm font-medium">Seu carrinho está vazio.</p>
                <p className="text-xs text-[#8C6D58]/80 mt-1">
                  Escolha bolos ou doces no cardápio para adicionar ao pedido.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 bg-white rounded-xl border border-[#EADFCF] flex items-start justify-between gap-3 shadow-2xs"
                  >
                    <div className="flex-1">
                      <h4 className="text-xs font-bold text-[#2C221E]">{item.produto.nome}</h4>
                      {item.personalizacao ? (
                        <div className="mt-1 text-[11px] text-[#6E5D53] space-y-0.5 bg-[#FAF7F2] p-2 rounded-lg border border-[#EADFCF]">
                          <p>• Massa: <span className="font-semibold text-[#2C221E]">{item.personalizacao.massa.nome}</span></p>
                          <p>• Recheio: <span className="font-semibold text-[#2C221E]">{item.personalizacao.recheio.nome}</span></p>
                          <p>• Cobertura: <span className="font-semibold text-[#2C221E]">{item.personalizacao.cobertura.nome}</span></p>
                          <p>• Tamanho: <span className="font-semibold text-[#2C221E]">{item.personalizacao.tamanho.nome}</span> ({item.personalizacao.tamanho.fatias})</p>
                          {item.personalizacao.observacao && (
                            <p className="text-[#A8532B] italic">• Obs: "{item.personalizacao.observacao}"</p>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#8C6D58] mt-0.5">Item tradicional do cardápio</p>
                      )}
                      <p className="mt-2 text-xs font-bold text-[#A8532B]">
                        R$ {item.precoUnitario.toFixed(2).replace('.', ',')}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="p-1 text-stone-400 hover:text-rose-600 transition-colors"
                        title="Remover item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="flex items-center gap-1.5 bg-[#FAF7F2] rounded-lg border border-[#EADFCF] px-2 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="text-[#6E5D53] hover:text-[#2C221E] font-bold px-1 text-xs"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold text-[#2C221E] min-w-4 text-center">
                          {item.quantidade}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="text-[#6E5D53] hover:text-[#2C221E] font-bold px-1 text-xs"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Data e Turno */}
          <div className="pt-4 border-t border-[#EADFCF]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] mb-2 flex items-center justify-between">
              <span>2. Data e Turno da Entrega</span>
              <span className="text-[10px] text-[#8C6D58] bg-[#EFE4D6] px-2 py-0.5 rounded font-semibold">
                Máximo 5 pedidos por dia
              </span>
            </h3>

            {/* Explicação da antecedência */}
            <div className="bg-white rounded-xl p-3 text-xs text-[#6E5D53] border border-[#EADFCF] mb-3 flex items-start gap-2">
              <Calendar className="w-4 h-4 text-[#A8532B] shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                • <strong>Antecedência mínima:</strong> 3 dias úteis para preparo artesanal.<br />
                • <strong>Vagas limitadas:</strong> Máximo de 5 encomendas por dia para garantir a qualidade de cada receita.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">
                  Data Desejada *
                </label>
                <input
                  type="date"
                  value={dataEntrega}
                  min={dataMinimaValida}
                  onChange={(e) => setDataEntrega(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs outline-hidden font-medium bg-white ${
                    validacaoData.disponivel
                      ? 'border-emerald-500 focus:border-emerald-600'
                      : 'border-rose-400 focus:border-rose-500'
                  }`}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#2C221E] block mb-1">
                  Turno de Atendimento *
                </label>
                <select
                  value={turno}
                  onChange={(e) => setTurno(e.target.value as Turno)}
                  className="w-full p-2.5 rounded-xl border border-[#EADFCF] text-xs outline-hidden font-medium bg-white focus:border-[#A8532B]"
                >
                  <option value="Manhã (09h às 12h)">Manhã (09h às 12h)</option>
                  <option value="Tarde (14h às 18h)">Tarde (14h às 18h)</option>
                </select>
              </div>
            </div>

            {/* Feedback da disponibilidade */}
            <div className="mt-2.5">
              {validacaoData.disponivel ? (
                <div className="p-2.5 bg-emerald-50/80 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-800">
                  <div className="flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Data com vagas disponíveis!</span>
                  </div>
                  <span className="font-bold text-[11px] bg-emerald-100/70 px-2 py-0.5 rounded">
                    {validacaoData.pedidosAtivos} de {validacaoData.limiteMaximo} vagas
                  </span>
                </div>
              ) : (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-800">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="font-medium">{validacaoData.motivo}</span>
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[#8C6D58]">Atalhos rápidos:</span>
                <button
                  type="button"
                  onClick={() => setDataEntrega(dataMinimaValida)}
                  className="px-2 py-0.5 rounded-lg bg-white border border-[#EADFCF] text-[#2C221E] hover:border-[#A8532B] transition-colors font-medium"
                >
                  {formatYMDToBR(dataMinimaValida)} (1ª livre)
                </button>
                <button
                  type="button"
                  onClick={() => setDataEntrega(dataSugeridaLotada)}
                  className="px-2 py-0.5 rounded-lg bg-white border border-[#EADFCF] text-[#6E5D53] hover:border-[#A8532B] transition-colors font-medium"
                >
                  {formatYMDToBR(dataSugeridaLotada)} (testar dia cheio)
                </button>
              </div>
            </div>
          </div>

          {/* 3. Dados de Contato e Entrega */}
          <div className="pt-4 border-t border-[#EADFCF] space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E5D53]">
              3. Dados para Contato e Entrega
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#2C221E] block mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome"
                  required
                  className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#2C221E] block mb-1">
                  WhatsApp / Telefone *
                </label>
                <input
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(35) 99999-9999"
                  required
                  className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[#2C221E] block mb-1">
                E-mail para Acompanhamento *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                required
                className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
              />
            </div>

            <div className="pt-1">
              <label className="text-xs font-semibold text-[#2C221E] block mb-1.5">
                Forma de Recebimento
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRetiradaNaLoja(true)}
                  className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                    retiradaNaLoja
                      ? 'border-[#A8532B] bg-white text-[#A8532B] font-bold shadow-2xs ring-1 ring-[#A8532B]'
                      : 'border-[#EADFCF] bg-white/70 text-[#6E5D53] hover:bg-white'
                  }`}
                >
                  <Store className="w-4 h-4 text-[#A8532B]" />
                  <span>Retirar no Ateliê</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRetiradaNaLoja(false)}
                  className={`p-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                    !retiradaNaLoja
                      ? 'border-[#A8532B] bg-white text-[#A8532B] font-bold shadow-2xs ring-1 ring-[#A8532B]'
                      : 'border-[#EADFCF] bg-white/70 text-[#6E5D53] hover:bg-white'
                  }`}
                >
                  <MapPin className="w-4 h-4 text-[#A8532B]" />
                  <span>Entrega em Domicílio</span>
                </button>
              </div>
            </div>

            {!retiradaNaLoja && (
              <div className="pt-1">
                <label className="text-xs font-medium text-[#2C221E] block mb-1">
                  Endereço Completo de Entrega (Itajubá - MG) *
                </label>
                <input
                  type="text"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Rua, número, bairro e ponto de referência"
                  required={!retiradaNaLoja}
                  className="w-full p-2.5 rounded-xl border border-[#EADFCF] bg-white text-xs outline-hidden focus:border-[#A8532B]"
                />
              </div>
            )}
          </div>

          {/* 4. Termo de Privacidade */}
          <div className="pt-4 border-t border-[#EADFCF]">
            <label className="flex items-start gap-2.5 cursor-pointer bg-white p-3 rounded-xl border border-[#EADFCF] hover:border-[#D8BEA7] transition-colors">
              <input
                type="checkbox"
                checked={consentimentoLGPD}
                onChange={(e) => setConsentimentoLGPD(e.target.checked)}
                className="mt-0.5 rounded text-[#A8532B] focus:ring-[#A8532B] w-4 h-4 border-stone-300"
              />
              <span className="text-[11px] text-[#6E5D53] leading-relaxed">
                Autorizo a confeitaria <strong>Laine &amp; Fabíola Bolos</strong> a utilizar meu nome, telefone e e-mail apenas para o contato e confirmação desta encomenda.
              </span>
            </label>
          </div>

          <div className="p-2.5 bg-[#FAF2EB] rounded-xl border border-[#E8D4C3] text-[11px] text-[#7A5A46] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#A8532B] shrink-0" />
            <span>
              Por ser um produto sob medida, alterações após o envio devem ser solicitadas diretamente com a confeitaria por telefone ou WhatsApp.
            </span>
          </div>
        </form>

        {/* Rodapé com Total e Confirmação */}
        <div className="p-5 border-t border-[#EADFCF] bg-white flex flex-col gap-3">
          {erroFormulario && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{erroFormulario}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C6D58]">
              Valor Total Estimado:
            </span>
            <span className="font-serif text-2xl font-bold text-[#2C221E]">
              R$ {valorTotal.toFixed(2).replace('.', ',')}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-[#EADFCF] text-[#6E5D53] text-xs font-bold rounded-xl hover:bg-[#F2EAE0] transition-colors"
            >
              Continuar Olhando
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={items.length === 0 || !validacaoData.disponivel || submitting}
              className="flex-2 py-2.5 bg-[#A8532B] hover:bg-[#8F431E] disabled:opacity-40 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <span>{submitting ? 'Registrando...' : 'Confirmar Encomenda'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

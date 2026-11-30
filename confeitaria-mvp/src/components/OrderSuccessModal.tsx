import React, { useState } from 'react';
import { CheckCircle2, MessageSquare, ArrowRight, Copy, Check } from 'lucide-react';
import { Order } from '../types';
import { formatYMDToBR, gerarLinkWhatsApp } from '../utils/businessRules';

interface OrderSuccessModalProps {
  order: Order | null;
  onClose: () => void;
  onGoToProfile: () => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  order,
  onClose,
  onGoToProfile,
}) => {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const linkWhatsApp = gerarLinkWhatsApp(order);

  const handleCopyProtocol = () => {
    navigator.clipboard.writeText(order.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] rounded-2xl max-w-lg w-full shadow-2xl border border-[#EADFCF] overflow-hidden text-center p-6 sm:p-8">
        {/* Ícone de Sucesso */}
        <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl mx-auto flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 stroke-[2.2]" />
        </div>

        <h2 className="font-serif text-2xl font-bold text-[#2C221E]">
          Encomenda Recebida com Sucesso!
        </h2>
        <p className="text-xs text-[#7A695F] mt-1.5 leading-relaxed">
          Seu pedido foi registrado em nosso ateliê com status inicial <strong>"Recebido"</strong>.
        </p>

        {/* Número do Protocolo */}
        <div className="mt-5 p-4 bg-white rounded-xl border border-[#EADFCF] flex items-center justify-between">
          <div className="text-left">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#8C6D58] block">
              Número de Protocolo
            </span>
            <span className="font-mono text-lg font-bold text-[#2C221E]">
              {order.id}
            </span>
          </div>
          <button
            onClick={handleCopyProtocol}
            className="px-3 py-1.5 bg-[#FAF7F2] text-[#6E5D53] hover:text-[#2C221E] border border-[#EADFCF] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>

        {/* Resumo */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-left">
          <div className="p-3 bg-white rounded-xl border border-[#EADFCF]">
            <span className="text-[10px] text-[#8C6D58] font-bold uppercase block">
              Data e Turno
            </span>
            <p className="text-xs font-bold text-[#2C221E] mt-0.5">
              {formatYMDToBR(order.dataEntrega)}
            </p>
            <p className="text-[11px] text-[#7A695F]">{order.turno}</p>
          </div>

          <div className="p-3 bg-white rounded-xl border border-[#EADFCF]">
            <span className="text-[10px] text-[#8C6D58] font-bold uppercase block">
              Valor Total
            </span>
            <p className="text-xs font-bold text-[#A8532B] mt-0.5">
              R$ {order.valorTotal.toFixed(2).replace('.', ',')}
            </p>
            <p className="text-[11px] text-[#7A695F]">Acerto na entrega</p>
          </div>
        </div>

        {/* Botão de WhatsApp */}
        <div className="mt-5 space-y-2">
          <a
            href={linkWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquare className="w-4 h-4 fill-current" />
            <span>Enviar Pedido no WhatsApp da Confeitaria</span>
          </a>

          <p className="text-[11px] text-[#8C6D58]">
            O botão abre o WhatsApp com a mensagem do pedido formatada para confirmação.
          </p>
        </div>

        {/* Ações Secundárias */}
        <div className="mt-5 pt-4 border-t border-[#EADFCF] flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2 text-xs font-bold text-[#6E5D53] hover:text-[#2C221E] rounded-lg hover:bg-[#F2EAE0] transition-colors"
          >
            Voltar ao Cardápio
          </button>
          <button
            onClick={() => {
              onClose();
              onGoToProfile();
            }}
            className="flex-1 py-2 bg-[#EFE4D6] hover:bg-[#E5D5C2] text-[#4A3223] text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-colors"
          >
            <span>Ver Meus Pedidos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

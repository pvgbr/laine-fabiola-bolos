import React, { useState, useMemo } from 'react';
import { X, Check, Sparkles, ShoppingBag } from 'lucide-react';
import { Product, CustomizationSelection, CustomizationOption } from '../types';

interface CustomizerModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (product: Product, customization: CustomizationSelection, price: number) => void;
}

export const CustomizerModal: React.FC<CustomizerModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const defaultMassa = product.massas?.[0] || { nome: 'Padrão', acrescimo: 0 };
  const defaultRecheio = product.recheios?.[0] || { nome: 'Padrão', acrescimo: 0 };
  const defaultCobertura = product.coberturas?.[0] || { nome: 'Padrão', acrescimo: 0 };
  const defaultTamanho = product.tamanhos?.[0] || { nome: 'Padrão', fatias: 'Padrão', acrescimo: 0 };

  const [selectedMassa, setSelectedMassa] = useState<CustomizationOption>(defaultMassa);
  const [selectedRecheio, setSelectedRecheio] = useState<CustomizationOption>(defaultRecheio);
  const [selectedCobertura, setSelectedCobertura] = useState<CustomizationOption>(defaultCobertura);
  const [selectedTamanho, setSelectedTamanho] = useState(defaultTamanho);
  const [observacao, setObservacao] = useState('');

  // Cálculo dinâmico do preço em tempo real
  const precoTotalCalculado = useMemo(() => {
    return (
      product.precoBase +
      (selectedMassa.acrescimo || 0) +
      (selectedRecheio.acrescimo || 0) +
      (selectedCobertura.acrescimo || 0) +
      (selectedTamanho.acrescimo || 0)
    );
  }, [
    product.precoBase,
    selectedMassa.acrescimo,
    selectedRecheio.acrescimo,
    selectedCobertura.acrescimo,
    selectedTamanho.acrescimo,
  ]);

  const handleConfirm = () => {
    const custom: CustomizationSelection = {
      massa: selectedMassa,
      recheio: selectedRecheio,
      cobertura: selectedCobertura,
      tamanho: selectedTamanho,
      observacao: observacao.trim(),
    };
    onAddToCart(product, custom, precoTotalCalculado);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#EADFCF] overflow-hidden">
        {/* Cabeçalho do Modal */}
        <div className="p-5 sm:p-6 bg-white border-b border-[#EADFCF] flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <img
              src={product.imagem}
              alt={product.nome}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-[#EADFCF] shadow-xs"
            />
            <div>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#A8532B] uppercase tracking-wider mb-0.5">
                <Sparkles className="w-3 h-3" /> Personalização
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#2C221E] leading-tight">
                {product.nome}
              </h2>
              <p className="text-xs text-[#7A695F] mt-0.5">
                Preço base: R$ {product.precoBase.toFixed(2).replace('.', ',')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-[#2C221E] hover:bg-[#F2EAE0] rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Opções de Personalização */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 divide-y divide-[#EADFCF]">
          {/* 1. Tamanho do Bolo */}
          {product.tamanhos && product.tamanhos.length > 0 && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2.5">
                1. Escolha o Tamanho
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.tamanhos.map((tam) => {
                  const isSelected = selectedTamanho.nome === tam.nome;
                  return (
                    <div
                      key={tam.nome}
                      onClick={() => setSelectedTamanho(tam)}
                      className={`cursor-pointer p-3 rounded-xl border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-[#A8532B] bg-white shadow-xs ring-1 ring-[#A8532B]'
                          : 'border-[#EADFCF] bg-white/70 hover:bg-white hover:border-[#D8BEA7]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? 'border-[#A8532B] bg-[#A8532B] text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#2C221E]">{tam.nome}</p>
                          <p className="text-[11px] text-[#7A695F]">{tam.fatias}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#A8532B]">
                        {tam.acrescimo > 0 ? `+ R$ ${tam.acrescimo.toFixed(2).replace('.', ',')}` : 'Incluso'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Tipo de Massa */}
          {product.massas && product.massas.length > 0 && (
            <div className="pt-5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2.5">
                2. Sabor da Massa
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.massas.map((massa) => {
                  const isSelected = selectedMassa.nome === massa.nome;
                  return (
                    <div
                      key={massa.nome}
                      onClick={() => setSelectedMassa(massa)}
                      className={`cursor-pointer p-3 rounded-xl border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-[#A8532B] bg-white shadow-xs ring-1 ring-[#A8532B]'
                          : 'border-[#EADFCF] bg-white/70 hover:bg-white hover:border-[#D8BEA7]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? 'border-[#A8532B] bg-[#A8532B] text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <p className="text-xs font-medium text-[#2C221E]">{massa.nome}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#A8532B]">
                        {massa.acrescimo > 0 ? `+ R$ ${massa.acrescimo.toFixed(2).replace('.', ',')}` : 'Incluso'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Recheio */}
          {product.recheios && product.recheios.length > 0 && (
            <div className="pt-5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2.5">
                3. Recheio
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.recheios.map((recheio) => {
                  const isSelected = selectedRecheio.nome === recheio.nome;
                  return (
                    <div
                      key={recheio.nome}
                      onClick={() => setSelectedRecheio(recheio)}
                      className={`cursor-pointer p-3 rounded-xl border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-[#A8532B] bg-white shadow-xs ring-1 ring-[#A8532B]'
                          : 'border-[#EADFCF] bg-white/70 hover:bg-white hover:border-[#D8BEA7]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? 'border-[#A8532B] bg-[#A8532B] text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <p className="text-xs font-medium text-[#2C221E]">{recheio.nome}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#A8532B]">
                        {recheio.acrescimo > 0 ? `+ R$ ${recheio.acrescimo.toFixed(2).replace('.', ',')}` : 'Incluso'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Cobertura */}
          {product.coberturas && product.coberturas.length > 0 && (
            <div className="pt-5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2.5">
                4. Cobertura
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.coberturas.map((cob) => {
                  const isSelected = selectedCobertura.nome === cob.nome;
                  return (
                    <div
                      key={cob.nome}
                      onClick={() => setSelectedCobertura(cob)}
                      className={`cursor-pointer p-3 rounded-xl border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-[#A8532B] bg-white shadow-xs ring-1 ring-[#A8532B]'
                          : 'border-[#EADFCF] bg-white/70 hover:bg-white hover:border-[#D8BEA7]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? 'border-[#A8532B] bg-[#A8532B] text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <p className="text-xs font-medium text-[#2C221E]">{cob.nome}</p>
                      </div>
                      <span className="text-xs font-semibold text-[#A8532B]">
                        {cob.acrescimo > 0 ? `+ R$ ${cob.acrescimo.toFixed(2).replace('.', ',')}` : 'Incluso'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. Observações */}
          <div className="pt-5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-1">
              5. Observações Especiais (Opcional)
            </label>
            <p className="text-[11px] text-[#8C6D58] mb-2">
              Nome na plaquinha de chocolate, detalhes de cores ou restrições alimentares.
            </p>
            <textarea
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Digite aqui observações para a confeiteira..."
              className="w-full p-3 rounded-xl border border-[#EADFCF] bg-white text-xs text-[#2C221E] focus:border-[#A8532B] focus:ring-1 focus:ring-[#A8532B] outline-hidden resize-none h-20"
              maxLength={250}
            />
          </div>
        </div>

        {/* Rodapé com Preço Total e Ação */}
        <div className="p-4 sm:p-5 bg-white border-t border-[#EADFCF] flex items-center justify-between gap-4">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#8C6D58] block">
              Valor Total do Bolo
            </span>
            <span className="font-serif text-2xl font-bold text-[#2C221E]">
              R$ {precoTotalCalculado.toFixed(2).replace('.', ',')}
            </span>
          </div>

          <button
            onClick={handleConfirm}
            className="px-5 py-3 bg-[#A8532B] hover:bg-[#8F431E] text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Adicionar ao Pedido</span>
          </button>
        </div>
      </div>
    </div>
  );
};

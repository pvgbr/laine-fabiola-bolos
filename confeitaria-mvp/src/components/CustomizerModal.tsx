import React, { useState, useMemo, useEffect } from 'react';
import { X, Check, Sparkles, ShoppingBag } from 'lucide-react';
import { Product, CustomizationSelection, CustomizationOption } from '../types';
import { DEFAULT_CUSTOMIZATION_OPTIONS } from '../data/mockData';

interface CustomizerModalProps {
  product: Product;
  customizableProducts?: Product[];
  onSelectProduct?: (product: Product) => void;
  onClose: () => void;
  onAddToCart: (product: Product, customization: CustomizationSelection, price: number) => void;
}

export const CustomizerModal: React.FC<CustomizerModalProps> = ({
  product,
  customizableProducts = [],
  onSelectProduct,
  onClose,
  onAddToCart,
}) => {
  const tamanhos = useMemo(
    () => (product.tamanhos && product.tamanhos.length > 0 ? product.tamanhos : DEFAULT_CUSTOMIZATION_OPTIONS.tamanhos),
    [product]
  );
  const massas = useMemo(
    () => (product.massas && product.massas.length > 0 ? product.massas : DEFAULT_CUSTOMIZATION_OPTIONS.massas),
    [product]
  );
  const recheios = useMemo(
    () => (product.recheios && product.recheios.length > 0 ? product.recheios : DEFAULT_CUSTOMIZATION_OPTIONS.recheios),
    [product]
  );
  const coberturas = useMemo(
    () => (product.coberturas && product.coberturas.length > 0 ? product.coberturas : DEFAULT_CUSTOMIZATION_OPTIONS.coberturas),
    [product]
  );

  const [selectedTamanho, setSelectedTamanho] = useState(tamanhos[0]);
  const [selectedMassa, setSelectedMassa] = useState<CustomizationOption>(massas[0]);
  const [selectedRecheio, setSelectedRecheio] = useState<CustomizationOption>(recheios[0]);
  const [selectedCobertura, setSelectedCobertura] = useState<CustomizationOption>(coberturas[0]);
  const [observacao, setObservacao] = useState('');

  // Sincroniza quando o usuário troca o bolo base dentro do modal
  useEffect(() => {
    setSelectedTamanho(tamanhos[0]);
    setSelectedMassa(massas[0]);
    setSelectedRecheio(recheios[0]);
    setSelectedCobertura(coberturas[0]);
  }, [product.id, tamanhos, massas, recheios, coberturas]);

  // Cálculo dinâmico do preço em tempo real
  const precoTotalCalculado = useMemo(() => {
    return (
      product.precoBase +
      (selectedMassa?.acrescimo || 0) +
      (selectedRecheio?.acrescimo || 0) +
      (selectedCobertura?.acrescimo || 0) +
      (selectedTamanho?.acrescimo || 0)
    );
  }, [
    product.precoBase,
    selectedMassa,
    selectedRecheio,
    selectedCobertura,
    selectedTamanho,
  ]);

  const handleConfirm = () => {
    const custom: CustomizationSelection = {
      massa: selectedMassa || massas[0],
      recheio: selectedRecheio || recheios[0],
      cobertura: selectedCobertura || coberturas[0],
      tamanho: selectedTamanho || tamanhos[0],
      observacao: observacao.trim(),
    };
    onAddToCart(product, custom, precoTotalCalculado);
    onClose();
  };

  const bolosOpcoes = customizableProducts.filter((p) => p.personalizavel);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#FAF7F2] rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#EADFCF] overflow-hidden">
        {/* Cabeçalho do Modal */}
        <div className="p-5 sm:p-6 bg-white border-b border-[#EADFCF] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={product.imagem}
              alt={product.nome}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-[#EADFCF] shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#A8532B] uppercase tracking-wider mb-0.5">
                <Sparkles className="w-3 h-3" /> Bolo Sob Encomenda • Personalização
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#2C221E] leading-tight truncate">
                {product.nome}
              </h2>
              <p className="text-xs text-[#7A695F] mt-0.5">
                Preço base: R$ {product.precoBase.toFixed(2).replace('.', ',')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-[#2C221E] hover:bg-[#F2EAE0] rounded-full transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Opções de Personalização */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 divide-y divide-[#EADFCF]">
          {/* Seletor rápido de estilo de bolo quando houver vários bolos personalizáveis */}
          {bolosOpcoes.length > 1 && onSelectProduct && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2">
                Estilo do Bolo / Kit Base
              </label>
              <div className="flex flex-wrap gap-1.5">
                {bolosOpcoes.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectProduct(b)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      b.id === product.id
                        ? 'bg-[#A8532B] text-white border-[#8C3F1B] shadow-2xs'
                        : 'bg-white text-[#6E5D53] border-[#EADFCF] hover:border-[#A8532B]'
                    }`}
                  >
                    {b.nome}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 1. Tamanho do Bolo */}
          <div className={bolosOpcoes.length > 1 && onSelectProduct ? 'pt-5' : ''}>
            <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2.5">
              1. Escolha o Tamanho
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {tamanhos.map((tam) => {
                const isSelected = selectedTamanho?.nome === tam.nome;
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
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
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
                    <span className="text-xs font-semibold text-[#A8532B] shrink-0 ml-2">
                      {tam.acrescimo > 0 ? `+ R$ ${tam.acrescimo.toFixed(2).replace('.', ',')}` : 'Incluso'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Tipo de Massa */}
          <div className="pt-5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2.5">
              2. Sabor da Massa
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {massas.map((massa) => {
                const isSelected = selectedMassa?.nome === massa.nome;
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
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-[#A8532B] bg-[#A8532B] text-white'
                            : 'border-stone-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <p className="text-xs font-medium text-[#2C221E]">{massa.nome}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#A8532B] shrink-0 ml-2">
                      {massa.acrescimo > 0 ? `+ R$ ${massa.acrescimo.toFixed(2).replace('.', ',')}` : 'Incluso'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Recheio */}
          <div className="pt-5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2.5">
              3. Recheio Artesanal
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recheios.map((recheio) => {
                const isSelected = selectedRecheio?.nome === recheio.nome;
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
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-[#A8532B] bg-[#A8532B] text-white'
                            : 'border-stone-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <p className="text-xs font-medium text-[#2C221E]">{recheio.nome}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#A8532B] shrink-0 ml-2">
                      {recheio.acrescimo > 0 ? `+ R$ ${recheio.acrescimo.toFixed(2).replace('.', ',')}` : 'Incluso'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Cobertura */}
          <div className="pt-5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#6E5D53] block mb-2.5">
              4. Cobertura e Acabamento
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {coberturas.map((cob) => {
                const isSelected = selectedCobertura?.nome === cob.nome;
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
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-[#A8532B] bg-[#A8532B] text-white'
                            : 'border-stone-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <p className="text-xs font-medium text-[#2C221E]">{cob.nome}</p>
                    </div>
                    <span className="text-xs font-semibold text-[#A8532B] shrink-0 ml-2">
                      {cob.acrescimo > 0 ? `+ R$ ${cob.acrescimo.toFixed(2).replace('.', ',')}` : 'Incluso'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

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
            type="button"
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

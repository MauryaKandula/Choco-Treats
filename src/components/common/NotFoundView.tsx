import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowLeft, Store } from 'lucide-react';

export const NotFoundView: React.FC = () => {
  const { setActiveTab } = useApp();

  return (
    <section className="py-24 px-4 text-center">
      <div className="max-w-lg mx-auto rounded-3xl p-8 sm:p-10 bg-[#17100D] border border-[rgba(215,189,150,0.16)] space-y-5">
        <p className="text-[11px] uppercase tracking-[0.22em] font-medium text-[#D4AF7A]">
          Error 404 · Choco by Ammu
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif-luxury font-medium text-[#F5ECE2]">
          This Sweet Corner Was Not Found
        </h1>
        <p className="text-sm text-[#B39F8D] leading-relaxed">
          The page you requested may have moved or the URL may contain a typo. Let us guide you back
          to our freshly tempered collections.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="btn-gold min-h-[46px] px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#120C0A] hover:bg-[#1E1410] border border-[rgba(215,189,150,0.24)] hover:border-[#D4AF7A] text-[#F5ECE2] text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Store className="w-4 h-4 text-[#D4AF7A]" />
            <span>Explore Chocolates</span>
          </button>
        </div>
      </div>
    </section>
  );
};

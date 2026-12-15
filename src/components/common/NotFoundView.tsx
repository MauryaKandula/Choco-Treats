import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowLeft, Store } from 'lucide-react';

export const NotFoundView: React.FC = () => {
  const { setActiveTab } = useApp();

  return (
    <section className="py-24 px-4 text-center">
      <div className="max-w-lg mx-auto soft-surface-card rounded-3xl p-8 sm:p-10 space-y-5">
        <p className="text-xs uppercase tracking-widest font-semibold text-[#593829]">
          Error 404 · Choco by Ammu
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif-luxury font-bold text-[#21130F]">
          This Sweet Corner Was Not Found
        </h1>
        <p className="text-sm text-[#382018]/80 leading-relaxed">
          The page you requested may have moved or the URL may contain a typo. Let us guide you back
          to our freshly tempered collections.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#382018] hover:bg-[#593829] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE4D4] border border-[#C4A477]/60 text-[#21130F] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Store className="w-4 h-4 text-[#593829]" />
            <span>Explore Chocolates</span>
          </button>
        </div>
      </div>
    </section>
  );
};

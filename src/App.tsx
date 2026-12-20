import React, { Suspense, lazy } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { Navbar } from './components/common/Navbar.tsx';
import { Footer } from './components/common/Footer.tsx';
import { Hero } from './components/home/Hero.tsx';
import { FlavorShowcase } from './components/home/FlavorShowcase.tsx';
import { PackagingShowcase } from './components/home/PackagingShowcase.tsx';
import { HomeFAQ } from './components/home/HomeFAQ.tsx';
import { CartDrawer } from './components/cart/CartDrawer.tsx';
import { SavedDrawer } from './components/wishlist/SavedDrawer.tsx';
import { MobileOrderBar } from './components/common/MobileOrderBar.tsx';
import { PolicyModal } from './components/common/PolicyModal.tsx';
import { ProductDetailModal } from './components/shop/ProductDetailModal.tsx';
import { CheckCircle2, ArrowRight, MessageCircle } from 'lucide-react';

const ShopCatalog = lazy(() =>
  import('./components/shop/ShopCatalog.tsx').then((m) => ({ default: m.ShopCatalog }))
);
const CustomBoxBuilder = lazy(() =>
  import('./components/custom/CustomBoxBuilder.tsx').then((m) => ({ default: m.CustomBoxBuilder }))
);
const OurStoryView = lazy(() =>
  import('./components/story/OurStoryView.tsx').then((m) => ({ default: m.OurStoryView }))
);
const BulkRetailView = lazy(() =>
  import('./components/bulk/BulkRetailView.tsx').then((m) => ({ default: m.BulkRetailView }))
);
const OrderTracking = lazy(() =>
  import('./components/tracking/OrderTracking.tsx').then((m) => ({ default: m.OrderTracking }))
);
const CertificationsView = lazy(() =>
  import('./components/certifications/CertificationsView.tsx').then((m) => ({
    default: m.CertificationsView,
  }))
);
const LegalPagesView = lazy(() =>
  import('./components/legal/LegalPagesView.tsx').then((m) => ({ default: m.LegalPagesView }))
);
const ContactView = lazy(() =>
  import('./components/common/ContactView.tsx').then((m) => ({ default: m.ContactView }))
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard.tsx').then((m) => ({ default: m.AdminDashboard }))
);
const NotFoundView = lazy(() =>
  import('./components/common/NotFoundView.tsx').then((m) => ({ default: m.NotFoundView }))
);

const RouteFallback: React.FC = () => (
  <div className="min-h-[50vh] flex items-center justify-center px-4 py-16">
    <div className="text-center space-y-2.5">
      <div className="w-7 h-7 mx-auto rounded-full border-2 border-[rgba(215,189,150,0.22)] border-t-[#D4AF7A] animate-spin" />
      <p className="text-[11px] uppercase tracking-[0.2em] text-[#B39F8D]">Loading</p>
    </div>
  </div>
);

const RevealSection: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) return <div>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
};

// Focused Homepage Bulk & Maker Story Band — zero hardcoded price tables
const HomeBulkAndStoryBand: React.FC = () => {
  const { setActiveTab, businessConfig, products } = useApp();
  const bulkCount = products.filter(
    (p) =>
      p.isActive &&
      p.publishState === 'published' &&
      typeof p.bulkRetailPrice === 'number' &&
      !p.bulkPriceUnspecified
  ).length;

  return (
    <section className="py-14 sm:py-20 border-b border-[rgba(215,189,150,0.14)] editorial-grain">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-[10] grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Bulk & Events */}
        <div className="p-7 sm:p-9 rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.16)] flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF7A] font-medium">
              Bulk &amp; Event Orders
            </p>
            <h2 className="text-3xl font-serif-luxury font-medium text-[#F5ECE2] tracking-tight">
              Weddings, return gifts &amp; <em className="italic font-normal text-[#D4AF7A]">retail stock.</em>
            </h2>
            <p className="text-sm text-[#B39F8D] leading-relaxed">
              {bulkCount > 0
                ? `Published bulk pack rates are available across ${bulkCount} packs for weddings, festive hampers, and cafés in Visakhapatnam.`
                : 'Request tailored batch pricing for weddings, corporate hampers, and retail counters in Visakhapatnam.'}{' '}
              {businessConfig.bulkMinPacks
                ? `Automatic bulk pricing starts at ${businessConfig.bulkMinPacks} packs.`
                : 'Minimum quantities and lead times are confirmed directly with our studio.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('bulk');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="btn-gold min-h-[46px] px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer"
            >
              <span>View bulk rates</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                'Hello Choco by Ammu! I would like to enquire about bulk chocolate packs.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#120C0A] hover:bg-[#241812] text-[#F5ECE2] text-xs font-medium inline-flex items-center gap-2 border border-[rgba(215,189,150,0.2)] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#D4AF7A]" />
              <span>WhatsApp enquiry</span>
            </a>
          </div>
        </div>

        {/* Maker Story */}
        <div className="p-7 sm:p-9 rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.16)] flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF7A] font-medium">
              Our Craft
            </p>
            <h2 className="text-3xl font-serif-luxury font-medium text-[#F5ECE2] tracking-tight">
              Tempered in small batches in <em className="italic font-normal text-[#D4AF7A]">Visakhapatnam.</em>
            </h2>
            <p className="text-sm text-[#B39F8D] leading-relaxed">
              Every batch is moulded, chilled, and hand-wrapped to order—without warehouse storage
              or mass-market shortcuts—so each pack reaches you crisp and fresh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('story');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#241812] hover:bg-[#2E1F17] border border-[rgba(215,189,150,0.28)] text-[#F5ECE2] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>Read our story</span>
              <ArrowRight className="w-4 h-4 text-[#D4AF7A]" />
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-xl border border-[rgba(215,189,150,0.18)] hover:border-[rgba(215,189,150,0.38)] text-[#B39F8D] hover:text-[#F5ECE2] text-xs font-medium cursor-pointer transition-colors"
            >
              Contact studio
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

const MainContent: React.FC = () => {
  const {
    activeTab,
    toastMessage,
    cartCount,
    selectedProductForModal,
    setSelectedProductForModal,
    businessConfig,
  } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const pageVariants = {
    initial: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -4 },
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0907] text-[#F5ECE2] selection:bg-[#D4AF7A]/25 selection:text-[#F5ECE2] relative">
      {businessConfig.holidayNotice && (
        <div className="bg-[#17100D] text-[#D4AF7A] text-center text-xs py-2 px-4 border-b border-[rgba(215,189,150,0.18)]">
          {businessConfig.holidayNotice}
        </div>
      )}

      <Navbar />

      <main className={`flex-1 ${cartCount > 0 ? 'pb-24 md:pb-0' : 'pb-0'}`}>
        {businessConfig.featureFlags.maintenanceMode && activeTab !== 'admin' ? (
          <section className="py-20 px-4 text-center max-w-xl mx-auto space-y-4">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF7A] font-medium">
              Scheduled Maintenance
            </p>
            <h1 className="text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
              Our Kitchen Storefront Is Temporarily Updating
            </h1>
            <p className="text-sm text-[#B39F8D] leading-relaxed">
              Online browsing is briefly paused while our Visakhapatnam studio completes scheduled
              updates. Reach us directly on{' '}
              <strong className="text-[#F5ECE2] tabular-nums">{businessConfig.businessPhone}</strong>.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <a
                href={businessConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Studio</span>
              </a>
            </div>
          </section>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'home' && (
                <div>
                  <Hero />
                  <RevealSection>
                    <FlavorShowcase />
                  </RevealSection>
                  <RevealSection>
                    <PackagingShowcase />
                  </RevealSection>
                  <RevealSection>
                    <HomeBulkAndStoryBand />
                  </RevealSection>
                  <RevealSection>
                    <HomeFAQ />
                  </RevealSection>
                </div>
              )}

              <Suspense fallback={<RouteFallback />}>
                {activeTab === 'shop' && <ShopCatalog />}
                {activeTab === 'customize' && <CustomBoxBuilder />}
                {activeTab === 'story' && <OurStoryView />}
                {activeTab === 'bulk' && <BulkRetailView />}
                {activeTab === 'track' && <OrderTracking />}
                {activeTab === 'certifications' && <CertificationsView />}
                {activeTab === 'legal' && <LegalPagesView />}
                {activeTab === 'contact' && <ContactView />}
                {activeTab === 'admin' && <AdminDashboard />}
                {activeTab === 'not-found' && <NotFoundView />}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <Footer />

      <MobileOrderBar />
      <CartDrawer />
      <SavedDrawer />
      <PolicyModal />

      {selectedProductForModal && activeTab !== 'shop' && (
        <ProductDetailModal
          product={selectedProductForModal}
          onClose={() => setSelectedProductForModal(null)}
        />
      )}

      {/* Polite feedback toast positioned cleanly near top-right so it never covers the bottom dock or actions */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="fixed top-[76px] sm:top-[84px] right-3.5 sm:right-6 z-[60] max-w-[calc(100vw-1.75rem)] sm:max-w-sm bg-[#1E1410] text-[#F5ECE2] px-4 py-3 rounded-xl shadow-[0_14px_36px_rgba(0,0,0,0.75)] border border-[#D4AF7A]/40 flex items-center gap-2.5 text-xs font-medium pointer-events-none"
          >
            <CheckCircle2 className="w-4 h-4 text-[#D4AF7A] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

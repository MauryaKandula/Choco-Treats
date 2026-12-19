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
import { CheckCircle2, ArrowRight, Sparkles, BookOpen, MessageCircle } from 'lucide-react';

// Route-level code splitting for secondary views so the initial storefront stays fast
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
    <div className="text-center space-y-2">
      <div className="w-8 h-8 mx-auto rounded-full border-2 border-[#C4A477] border-t-[#21130F] animate-spin" />
      <p className="text-xs uppercase tracking-widest text-[#593829] font-semibold">Loading…</p>
    </div>
  </div>
);

const RevealSection: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) return <div>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
};

// Focused Homepage Bulk & Corporate Gifting + Our Story Preview Band
const HomeBulkAndStoryBand: React.FC = () => {
  const { setActiveTab, businessConfig } = useApp();

  return (
    <section className="py-16 sm:py-20 border-b border-[#C4A477]/30 bg-[#FFFDF9]/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Bulk & Corporate Gifting */}
        <div className="p-8 sm:p-10 rounded-3xl bg-[#21130F] text-[#FAF5EC] border border-[#C4A477]/30 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#C4A477] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bulk & Corporate Gifting</span>
            </div>
            <h2 className="text-3xl font-serif-luxury font-bold tracking-tight">
              Weddings, Celebrations & Retail Orders
            </h2>
            <p className="text-sm text-[#EFE4D4]/85 leading-relaxed">
              Verified bulk pack pricing starts from ₹50 for Dry Fruit packs, ₹80 for Berry and
              Lollipop packs, ₹100 for White Chocolate Strips, and ₹600 for 50-piece Coffee
              celebration packs. Custom ribbons and bespoke message cards available on request.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('bulk');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#C4A477] hover:bg-[#D5B88E] text-[#21130F] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>View Bulk Pricing</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                'Hello Choco by Ammu! I would like to enquire about bulk / corporate chocolate packs.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#382018] hover:bg-[#593829] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-2 border border-[#C4A477]/30 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#C4A477]" />
              <span>WhatsApp Enquiry</span>
            </a>
          </div>
        </div>

        {/* Our Story Preview */}
        <div className="p-8 sm:p-10 rounded-3xl bg-[#FAF5EC] border border-[#C4A477]/50 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#593829] font-semibold">
              <BookOpen className="w-3.5 h-3.5 text-[#B98459]" />
              <span>Our Story</span>
            </div>
            <h2 className="text-3xl font-serif-luxury font-bold text-[#21130F] tracking-tight">
              Handcrafted in Small Batches in Visakhapatnam
            </h2>
            <p className="text-sm text-[#382018]/85 leading-relaxed">
              Every pack from Choco by Ammu is tempered, moulded, and hand-packed with attention to
              flavour and presentation—ideal for everyday indulgence, birthdays, festive trays, and
              thoughtful personal gifts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('story');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>Read Our Story</span>
              <ArrowRight className="w-4 h-4 text-[#C4A477]" />
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white hover:bg-[#EFE4D4]/70 text-[#21130F] text-xs font-semibold border border-[#C4A477]/55 cursor-pointer transition-colors"
            >
              <span>Contact Studio</span>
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
    selectedProductForModal,
    setSelectedProductForModal,
    businessConfig,
  } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const pageVariants = {
    initial: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -6 },
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF5EC] text-[#21130F] selection:bg-[#C4A477]/30 selection:text-[#21130F] relative">
      {businessConfig.holidayNotice && (
        <div className="bg-[#21130F] text-[#FAF5EC] text-center text-xs py-2 px-4 border-b border-[#C4A477]/30">
          {businessConfig.holidayNotice}
        </div>
      )}

      <Navbar />

      <main className="flex-1 pb-24 md:pb-0">
        {businessConfig.featureFlags.maintenanceMode && activeTab !== 'admin' ? (
          <section className="py-20 px-4 text-center max-w-xl mx-auto space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#593829] font-semibold">
              Scheduled Maintenance
            </p>
            <h1 className="text-3xl font-serif-luxury font-bold text-[#21130F]">
              Our Kitchen Storefront Is Temporarily Updating
            </h1>
            <p className="text-sm text-[#382018]/85 leading-relaxed">
              Online ordering and browsing are briefly paused while our Visakhapatnam studio completes
              scheduled updates. You can still reach us directly by phone or WhatsApp at{' '}
              <strong className="font-mono">{businessConfig.businessPhone}</strong>.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <a
                href={businessConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-2"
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
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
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

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-50 bg-[#21130F] text-[#FAF5EC] px-4 py-3 rounded-xl shadow-xl border border-[#C4A477]/45 flex items-center gap-2.5 text-xs font-medium"
          >
            <CheckCircle2 className="w-4 h-4 text-[#C4A477] shrink-0" />
            <span>{toastMessage}</span>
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

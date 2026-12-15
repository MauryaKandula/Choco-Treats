import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { Navbar } from './components/common/Navbar.tsx';
import { Footer } from './components/common/Footer.tsx';
import { Hero } from './components/home/Hero.tsx';
import { FlavorShowcase } from './components/home/FlavorShowcase.tsx';
import { PackagingShowcase } from './components/home/PackagingShowcase.tsx';
import { OrderingSteps } from './components/home/OrderingSteps.tsx';
import { DeliveryChecker } from './components/home/DeliveryChecker.tsx';
import { HomeFAQ } from './components/home/HomeFAQ.tsx';
import { ShopCatalog } from './components/shop/ShopCatalog.tsx';
import { CustomBoxBuilder } from './components/custom/CustomBoxBuilder.tsx';
import { OurStoryView } from './components/story/OurStoryView.tsx';
import { BulkRetailView } from './components/bulk/BulkRetailView.tsx';
import { OrderTracking } from './components/tracking/OrderTracking.tsx';
import { CertificationsView } from './components/certifications/CertificationsView.tsx';
import { LegalPagesView } from './components/legal/LegalPagesView.tsx';
import { ContactView } from './components/common/ContactView.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import { NotFoundView } from './components/common/NotFoundView.tsx';
import { CartDrawer } from './components/cart/CartDrawer.tsx';
import { SavedDrawer } from './components/wishlist/SavedDrawer.tsx';
import { MobileOrderBar } from './components/common/MobileOrderBar.tsx';
import { PolicyModal } from './components/common/PolicyModal.tsx';
import { ProductDetailModal } from './components/shop/ProductDetailModal.tsx';
import { CheckCircle2, MessageCircle } from 'lucide-react';

const RevealSection: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
};

const MainContent: React.FC = () => {
  const {
    activeTab,
    toastMessage,
    selectedProductForModal,
    setSelectedProductForModal,
    businessConfig,
    cartCount,
  } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const pageVariants = {
    initial: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 },
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF5EC] text-[#21130F] selection:bg-[#C4A477]/30 selection:text-[#21130F] relative">
      {/* Holiday / Maintenance Top Notice if configured */}
      {businessConfig.holidayNotice && (
        <div className="bg-[#21130F] text-[#FAF5EC] text-center text-xs py-2 px-4 border-b border-[#C4A477]/30">
          {businessConfig.holidayNotice}
        </div>
      )}

      {/* Top Bar */}
      <Navbar />

      {/* Main Routed Content */}
      <main className="flex-1 pb-28 md:pb-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'home' && (
              <div className="space-y-0">
                <Hero />
                <RevealSection>
                  <FlavorShowcase />
                </RevealSection>
                <RevealSection>
                  <PackagingShowcase />
                </RevealSection>
                <RevealSection>
                  <OrderingSteps />
                </RevealSection>
                <RevealSection>
                  <OrderTracking embedded />
                </RevealSection>
                <RevealSection>
                  <DeliveryChecker />
                </RevealSection>
                <RevealSection>
                  <HomeFAQ />
                </RevealSection>
              </div>
            )}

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
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Boutique Footer */}
      <Footer />

      {/* Floating WhatsApp Business Support (hidden when desktop cart pill occupies bottom-right or inside /admin) */}
      {activeTab !== 'admin' && (
        <a
          href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
            'Hi Choco by Ammu! I would like to enquire about artisan chocolates.'
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Choco by Ammu on WhatsApp (+91 8121216789)"
          className={`fixed z-30 left-4 sm:left-6 bottom-20 md:bottom-6 min-h-[44px] px-3.5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white shadow-lg border border-white/20 inline-flex items-center gap-2 text-xs font-semibold transition-transform hover:scale-103 ${
            cartCount > 0 ? 'hidden sm:inline-flex' : 'inline-flex'
          }`}
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">WhatsApp Us</span>
        </a>
      )}

      {/* Overlays & Drawers */}
      <MobileOrderBar />
      <CartDrawer />
      <SavedDrawer />
      <PolicyModal />

      {/* Global Product Detail Modal */}
      {selectedProductForModal && activeTab !== 'shop' && (
        <ProductDetailModal
          product={selectedProductForModal}
          onClose={() => setSelectedProductForModal(null)}
        />
      )}

      {/* Accessible Toast Notification */}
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

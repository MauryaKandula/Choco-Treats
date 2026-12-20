import React, { useEffect } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { X, Truck, ShieldCheck, Thermometer, Lock } from 'lucide-react';

export const PolicyModal: React.FC = () => {
  const { activePolicyModal, setActivePolicyModal, businessConfig } = useApp();

  useEffect(() => {
    if (!activePolicyModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePolicyModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activePolicyModal, setActivePolicyModal]);

  if (!activePolicyModal) return null;

  const closeModal = () => setActivePolicyModal(null);

  const getPolicyContent = () => {
    switch (activePolicyModal) {
      case 'delivery':
        return {
          title: 'Local Delivery & Serviceability Policy',
          icon: Truck,
          content: (
            <div className="space-y-4 text-xs sm:text-sm text-[#B39F8D] leading-relaxed">
              <p>
                <strong className="text-[#F5ECE2]">Handcrafted & Delivered Fresh:</strong> Because
                artisan chocolate is sensitive to heat, vibrations, and humidity,{' '}
                {businessConfig.brandName} delivers locally within our primary service zone.
              </p>
              <h4 className="font-semibold text-[#F5ECE2] pt-1">1. Delivery Zones & Pincodes</h4>
              <p>
                We service selected local pincodes ({businessConfig.serviceablePincodes.join(', ')}
                ). Deliveries to adjacent localities are confirmed individually when you enquire.
              </p>
              <h4 className="font-semibold text-[#F5ECE2] pt-1">2. Transparent Delivery Charges</h4>
              <p>
                The cost of your handcrafted chocolates is clearly separated from delivery fees. Any
                delivery fee is displayed before you confirm your order.
              </p>
              <h4 className="font-semibold text-[#F5ECE2] pt-1">3. Self-Pickup</h4>
              <p>
                Customers within our city can arrange free self-pickup directly from our kitchen
                studio by appointment.
              </p>
            </div>
          ),
        };
      case 'storage':
        return {
          title: 'Chocolate Care & Storage Guidelines',
          icon: Thermometer,
          content: (
            <div className="space-y-4 text-xs sm:text-sm text-[#B39F8D] leading-relaxed">
              <p>
                Handcrafted chocolates reward cool, dry storage away from heat and strong aromas:
              </p>
              <h4 className="font-semibold text-[#F5ECE2] pt-1">Ideal Storage Temperature</h4>
              <p>
                Store in a dry, shaded place between 16°C and 20°C away from direct sunlight,
                spices, and heat sources.
              </p>
              <h4 className="font-semibold text-[#F5ECE2] pt-1">Summer Refrigeration Care</h4>
              <p>
                If ambient temperature exceeds 24°C, keep your chocolates sealed inside an airtight
                container or zip pouch in the lower compartment of your refrigerator.
              </p>
              <h4 className="font-semibold text-[#F5ECE2] pt-1">The 10-Minute Resting Rule</h4>
              <p>
                When taking cold chocolates out, allow them to rest in their sealed wrapping at room
                temperature for 10 minutes before eating to prevent condensation and preserve their
                smooth melt.
              </p>
            </div>
          ),
        };
      case 'cancellation':
        return {
          title: 'Order Confirmation & Cancellation Terms',
          icon: ShieldCheck,
          content: (
            <div className="space-y-4 text-xs sm:text-sm text-[#B39F8D] leading-relaxed">
              <p>Every chocolate is freshly tempered to order. Here is how order schedules work:</p>
              <h4 className="font-semibold text-[#F5ECE2] pt-1">Order Acceptance</h4>
              <p>
                An order is scheduled for tempering once confirmed by our Visakhapatnam studio for
                your requested date and quantity.
              </p>
              <h4 className="font-semibold text-[#F5ECE2] pt-1">Modifications & Cancellations</h4>
              <p>
                For standard packs, modifications are welcomed before batch preparation begins. For
                personalized gift boxes with custom-printed tags or custom ribbons, changes must be
                made before printing and packaging commences.
              </p>
            </div>
          ),
        };
      case 'privacy':
      default:
        return {
          title: 'Privacy & Data Commitment',
          icon: Lock,
          content: (
            <div className="space-y-4 text-xs sm:text-sm text-[#B39F8D] leading-relaxed">
              <p>At {businessConfig.brandName}, we value your privacy and simplicity:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>We do not sell, rent, or trade your personal information.</li>
                <li>
                  Your shopping bag items are stored in your device&apos;s local browser storage.
                </li>
                <li>
                  Your contact details and address are used exclusively to process your chocolate
                  order and coordinate delivery.
                </li>
                <li>No third-party ad pixels or marketing trackers are embedded.</li>
              </ul>
            </div>
          ),
        };
    }
  };

  const policy = getPolicyContent();
  const Icon = policy.icon;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      onClick={closeModal}
    >
      <div
        className="relative bg-[#17100D] text-[#F5ECE2] rounded-t-3xl sm:rounded-2xl max-w-lg w-full border border-[rgba(215,189,150,0.2)] shadow-2xl overflow-hidden p-6 sm:p-7 my-0 sm:my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1 bg-[rgba(215,189,150,0.3)] rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between pb-4 border-b border-[rgba(215,189,150,0.14)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.2)] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-[#D4AF7A]" />
            </div>
            <h3
              id="policy-modal-title"
              className="font-serif-luxury font-medium text-xl text-[#F5ECE2] leading-tight"
            >
              {policy.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[rgba(215,189,150,0.16)] hover:border-[#D4AF7A] text-[#F5ECE2] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 max-h-[65vh] overflow-y-auto pr-1">{policy.content}</div>

        <div className="mt-6 pt-4 border-t border-[rgba(215,189,150,0.14)] text-right">
          <button
            type="button"
            onClick={closeModal}
            className="btn-gold min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};

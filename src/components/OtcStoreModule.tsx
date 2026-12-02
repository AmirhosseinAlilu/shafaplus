import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Minus,
  Pill,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import {
  CartItem,
  DetectedInteraction,
  OtcCategory,
  OTCProduct,
  Prescription,
  PrescriptionItem,
  UserRole,
} from '../types/pharmacy';
import { DRUG_INTERACTION_RULES } from '../data/mockPharmacyData';
import { detectDrugInteractions, formatCurrency, formatDigits } from '../utils/pharmacyLogic';

interface OtcStoreModuleProps {
  userRole: UserRole;
  prescriptions?: Prescription[];
  products: OTCProduct[];
  cartItems: CartItem[];
  activePrescriptionItems: PrescriptionItem[];
  detectedInteractions: DetectedInteraction[];
  onAddToCart: (productId: string) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onLoadInteractionDemoPreset: () => void;
}

const CategoryTabs: { key: OtcCategory; label: string }[] = [
  { key: 'all', label: 'All Supplements & OTC' },
  { key: 'cardiovascular', label: 'Cardiovascular' },
  { key: 'vitamins', label: 'Vitamins & Immunity' },
  { key: 'pain_relief', label: 'Pain Relief' },
  { key: 'herbal_cognitive', label: 'Cognitive & Herbal' },
];

export const OtcStoreModule: React.FC<OtcStoreModuleProps> = ({
  userRole,
  prescriptions = [],
  products,
  cartItems,
  activePrescriptionItems,
  detectedInteractions,
  onAddToCart,
  onUpdateQuantity,
  onRemoveFromCart,
  onLoadInteractionDemoPreset,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<OtcCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [checkoutSuccessMessage, setCheckoutSuccessMessage] = useState<string | null>(null);
  const [acknowledgedInteractions, setAcknowledgedInteractions] = useState<boolean>(false);

  // Pharmacist-only Clinical Regimen Screener state (completely separate from patient cart)
  const [screenedRxId, setScreenedRxId] = useState<string>(prescriptions[0]?.id ?? '');
  const [clinicalScreenIds, setClinicalScreenIds] = useState<string[]>([
    'otc-aspirin-80',
    'otc-ginkgo-120',
  ]);

  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategory === 'all' || p.category === selectedCategory;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      p.title.toLowerCase().includes(query) ||
      p.brand.toLowerCase().includes(query) ||
      p.clinicalSummary.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  if (userRole === 'pharmacist') {
    const selectedRx =
      prescriptions.find((p) => p.id === screenedRxId) ?? prescriptions[0] ?? null;
    const screenedCartEquivalent: CartItem[] = clinicalScreenIds.map((productId) => ({
      productId,
      quantity: 1,
    }));
    const pharmacistInteractions = detectDrugInteractions(
      screenedCartEquivalent,
      selectedRx?.items ?? [],
      products,
      DRUG_INTERACTION_RULES
    );

    const toggleScreenedAgent = (productId: string) => {
      setClinicalScreenIds((prev) =>
        prev.includes(productId)
          ? prev.filter((id) => id !== productId)
          : [...prev, productId]
      );
    };

    return (
      <div className="space-y-6" data-testid="pharmacist-ddie-checker">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 flex items-center gap-2 mb-1">
                <Stethoscope className="w-4 h-4" />
                <span>Clinical Decision Support · Pharmacodynamic & CYP450 Screener</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                Clinical Drug-Drug Interaction Checker (DDIE Reference)
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {prescriptions.map((rx) => (
                <button
                  key={rx.id}
                  type="button"
                  onClick={() => setScreenedRxId(rx.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    selectedRx?.id === rx.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  Screen Rx #{rx.trackingCode} ({rx.patientName})
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CategoryTabs.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat.key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search formulary or supplement..."
                aria-label="Search OTC reference formulary"
                className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </section>

        {pharmacistInteractions.length > 0 && (
          <section
            role="alert"
            data-testid="pharmacist-ddie-alert-banner"
            className="bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-600 dark:border-rose-500 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-rose-200 dark:border-rose-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-rose-950 dark:text-rose-100">
                    Contraindication & DDIE Findings ({formatDigits(pharmacistInteractions.length)} Detected)
                  </h2>
                  <p className="text-xs text-rose-800 dark:text-rose-300 mt-0.5">
                    Screened against {selectedRx ? `Rx #${selectedRx.trackingCode} (${selectedRx.patientName})` : 'selected clinical regimen'}.
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-rose-800 dark:text-rose-200 bg-rose-200/70 dark:bg-rose-900/70 px-3 py-1.5 rounded-lg whitespace-nowrap self-start sm:self-center">
                Clinical Action Required
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pharmacistInteractions.map((inter) => (
                <div
                  key={inter.ruleId}
                  className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80 space-y-2"
                >
                  <div className="text-xs font-extrabold text-rose-700 dark:text-rose-400">
                    {inter.mechanismTitle}
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Pair: “{inter.substanceAName}” + “{inter.substanceBName}”
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {inter.clinicalExplanation}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredProducts.map((product) => {
              const isScreened = clinicalScreenIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-shadow ${
                    isScreened
                      ? 'border-indigo-500 ring-1 ring-indigo-500/30'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-700 dark:text-indigo-400 shrink-0">
                        <Pill className="w-5 h-5" />
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {product.categoryLabel}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                        {product.title}
                      </h3>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Active: {product.activeIngredients.join(', ')}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg">
                      {product.usageWarning}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      SKU: {product.sku}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleScreenedAgent(product.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        isScreened
                          ? 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                    >
                      {isScreened ? 'Remove from Screen' : 'Add to Regimen Screen'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FlaskConical className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Clinical Screen Bench
                  </h3>
                </div>
                <span className="text-xs font-bold text-slate-500 tabular-nums">
                  {formatDigits(clinicalScreenIds.length)} agent(s)
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-1.5">
                <div className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>Active Rx Drugs Evaluated:</span>
                </div>
                <div className="text-[11px] text-indigo-800 dark:text-indigo-300 leading-relaxed">
                  {selectedRx
                    ? selectedRx.items.map((i) => i.prescribedName).join(' · ')
                    : 'No patient Rx selected'}
                </div>
              </div>

              {clinicalScreenIds.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  Select one or more OTC agents on the left to evaluate regimen safety.
                </div>
              ) : (
                <div className="space-y-2">
                  {clinicalScreenIds.map((pid) => {
                    const p = products.find((prod) => prod.id === pid);
                    if (!p) return null;
                    return (
                      <div
                        key={pid}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-slate-900 dark:text-white truncate">
                          {p.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleScreenedAgent(pid)}
                          aria-label={`Remove ${p.title} from screen`}
                          className="text-rose-600 hover:underline font-semibold shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setClinicalScreenIds(['otc-aspirin-80', 'otc-ginkgo-120'])}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Reset Reference Test Preset
              </button>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  const detailedCart = cartItems
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { product, quantity: item.quantity } : null;
    })
    .filter((x): x is { product: OTCProduct; quantity: number } => x !== null);

  const cartSubtotal = detailedCart.reduce(
    (sum, entry) => sum + entry.product.priceUsd * entry.quantity,
    0
  );

  const hasSevereInteraction = detectedInteractions.some(
    (i) => i.severity === 'severe'
  );

  const handleOtcCheckout = () => {
    if (detailedCart.length === 0) return;
    setCheckoutSuccessMessage(
      'Your OTC order has been logged for final pharmacist clearance and bundled with your fulfillment shipment.'
    );
  };

  return (
    <div className="space-y-6" data-testid="otc-store-module">
      {/* Store Header & Filter Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2 mb-1">
              <span>Smart OTC Store & Supplements</span>
              <span aria-hidden="true">·</span>
              <span>Powered by Real-Time Drug Interaction Engine (DDIE)</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              OTC Pharmacy Catalog & Interaction Checker
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              onLoadInteractionDemoPreset();
              setAcknowledgedInteractions(false);
              setCheckoutSuccessMessage(null);
            }}
            className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-100 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Reset Interaction Demo Preset (Aspirin + Ginkgo + Warfarin)</span>
          </button>
        </div>

        {/* Category Filter & Live Search */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {CategoryTabs.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat.key
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search medication, supplement, or brand..."
              aria-label="Search OTC products and supplements"
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </section>

      {/* Prominent Drug Interaction Warning Banner */}
      {detectedInteractions.length > 0 && (
        <section
          role="alert"
          data-testid="drug-interaction-warning-banner"
          className="bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-600 dark:border-rose-500 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-rose-200 dark:border-rose-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-rose-950 dark:text-rose-100">
                  Drug Interaction Alert ({formatDigits(detectedInteractions.length)} Detected)
                </h2>
                <p className="text-xs text-rose-800 dark:text-rose-300 mt-0.5">
                  ShafaPlus clinical screening flagged active pharmacological conflicts between your shopping cart and prescribed medications.
                </p>
              </div>
            </div>

            <span className="text-xs font-extrabold text-rose-800 dark:text-rose-200 bg-rose-200/70 dark:bg-rose-900/70 px-3 py-1.5 rounded-lg whitespace-nowrap self-start sm:self-center">
              Severity: High Pharmacological Risk
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {detectedInteractions.map((inter) => (
              <div
                key={inter.ruleId}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/80 space-y-2"
              >
                <div className="text-xs font-extrabold text-rose-700 dark:text-rose-400">
                  {inter.mechanismTitle}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Conflict Pair: “{inter.substanceAName}” + “{inter.substanceBName}”
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {inter.clinicalExplanation}
                </p>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
                  {inter.pharmacistRecommendation}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Layout: Products Grid (8 cols) + Smart Cart & Rx Cross-Check (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Products Grid */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredProducts.map((product) => {
            const cartEntry = cartItems.find((c) => c.productId === product.id);
            const inCartQty = cartEntry?.quantity ?? 0;

            return (
              <div
                key={product.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-emerald-500/60 transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
                      <Pill className="w-6 h-6" />
                    </div>
                    <div className="text-right text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{product.categoryLabel}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Stock: {formatDigits(product.stockCount)}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                      {product.title}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {product.brand} · {product.dosageTag} · {product.packCountLabel}
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {product.clinicalSummary}
                  </p>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg">
                    {product.usageWarning}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(product.priceUsd)}
                  </div>

                  {inCartQty > 0 ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${product.title}`}
                        onClick={() => onUpdateQuantity(product.id, -1)}
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold w-6 text-center tabular-nums">
                        {formatDigits(inCartQty)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${product.title}`}
                        onClick={() => onUpdateQuantity(product.id, 1)}
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddToCart(product.id)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add to Cart</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Sticky Column (4 cols): Shopping Cart + Interaction Cross-Check */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Cart & Safety Screener
                </h3>
              </div>
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                {formatDigits(detailedCart.length)} item(s)
              </span>
            </div>

            {/* Active Prescription Context */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Active Prescription Drugs Screened:</span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {activePrescriptionItems.length > 0
                  ? activePrescriptionItems.map((i) => i.prescribedName).join(' · ')
                  : 'No active e-prescription on file — screening OTC items against each other.'}
              </div>
            </div>

            {/* Cart Items List */}
            {detailedCart.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Your OTC cart is empty.
              </div>
            ) : (
              <div className="space-y-3">
                {detailedCart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {product.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {formatDigits(quantity)} × {formatCurrency(product.priceUsd)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveFromCart(product.id)}
                      aria-label={`Remove ${product.title} from cart`}
                      data-testid={`remove-cart-item-${product.id}`}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Interaction Safety Gate */}
            {hasSevereInteraction && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 space-y-2.5">
                <div className="flex items-start gap-2 text-xs font-bold text-rose-900 dark:text-rose-200">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    Severe interaction detected. Please remove conflicting OTC items or confirm explicit physician authorization below.
                  </span>
                </div>
                <label className="flex items-center gap-2 text-xs text-rose-900 dark:text-rose-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acknowledgedInteractions}
                    onChange={(e) => setAcknowledgedInteractions(e.target.checked)}
                    className="rounded border-rose-400 text-rose-600 focus:ring-rose-500"
                  />
                  <span>I acknowledge this warning and have physician approval.</span>
                </label>
              </div>
            )}

            {checkoutSuccessMessage && (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{checkoutSuccessMessage}</span>
              </div>
            )}

            {/* Cart Total & Checkout */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-sm font-extrabold text-slate-900 dark:text-white">
                <span>OTC Cart Subtotal:</span>
                <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatCurrency(cartSubtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleOtcCheckout}
                disabled={
                  detailedCart.length === 0 ||
                  (hasSevereInteraction && !acknowledgedInteractions)
                }
                data-testid="otc-checkout-btn"
                className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold ${
                  detailedCart.length > 0 &&
                  (!hasSevereInteraction || acknowledgedInteractions)
                    ? 'bg-emerald-700 hover:bg-emerald-800 !text-white cursor-pointer'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-not-allowed'
                }`}
              >
                {hasSevereInteraction && !acknowledgedInteractions
                  ? 'Resolve Interaction Warning to Checkout'
                  : 'Complete OTC Supplement Order'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

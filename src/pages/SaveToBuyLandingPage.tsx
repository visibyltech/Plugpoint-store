import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Calculator, CheckCircle2 } from 'lucide-react';
import { InstallmentFrequency, formatNaira } from '../types/store';
import { useCatalog } from '../context/CatalogContext';
import { ProductImage } from '../components/ProductImage';

export function SaveToBuyLandingPage() {
  const { products } = useCatalog();
  const navigate = useNavigate();

  const eligibleProducts = useMemo(
    () => products.filter((p) => p.active && p.saveToBuyEligible && p.stock > 0),
    [products]
  );

  const [selectedId, setSelectedId] = useState<string>(eligibleProducts[0]?.id || '');
  const [frequency, setFrequency] = useState<InstallmentFrequency>('weekly');
  const [durationCount, setDurationCount] = useState<number>(12);
  const [depositPercent, setDepositPercent] = useState<number>(20);

  const activeProduct =
    eligibleProducts.find((p) => p.id === selectedId) || eligibleProducts[0];

  const durationOptions =
    frequency === 'daily'
      ? [30, 60, 90]
      : frequency === 'weekly'
      ? [4, 8, 12, 24]
      : [2, 3, 6, 12];

  const handleFrequencyChange = (nextFreq: InstallmentFrequency) => {
    setFrequency(nextFreq);
    if (nextFreq === 'daily') setDurationCount(30);
    else if (nextFreq === 'weekly') setDurationCount(12);
    else setDurationCount(3);
  };

  const totalAmount = activeProduct?.price || 0;
  const initialDeposit = Math.round((totalAmount * depositPercent) / 100);
  const remainingAfterDeposit = Math.max(0, totalAmount - initialDeposit);
  const installmentAmount =
    durationCount > 0 ? Math.ceil(remainingAfterDeposit / durationCount) : remainingAfterDeposit;

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="bg-[#0B0B0D] text-white rounded-2xl p-8 sm:p-10 border border-[#D4AF37]/30 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold text-[#D4AF37]">Save to Buy · Pay Small Small</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight text-balance">
              Lock In Today’s Price. Pay Daily, Weekly, or Monthly at Your Own Pace.
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed max-w-2xl">
              Select any appliance below, customize your deposit and installment schedule, and pay seamlessly into Plugpoints’ Moniepoint MFB or Globus Bank accounts. Upload receipts for every deposit and monitor your verified balance in real time.
            </p>
            <div className="flex flex-wrap gap-6 pt-2 text-xs text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
                Zero hidden credit fees
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
                Receipt verification per installment
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
                Full balance dashboard
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#151519] border border-zinc-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
              <Calculator className="w-4 h-4" />
              Live Installment Preview
            </div>

            {activeProduct && (
              <>
                <div className="flex items-center gap-3 pb-3 border-b border-zinc-800">
                  <div className="w-16 h-12 rounded-md overflow-hidden bg-zinc-900 shrink-0">
                    <ProductImage src={activeProduct.imageUrl} alt={activeProduct.name} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-zinc-400">{activeProduct.brand}</div>
                    <div className="text-sm font-semibold text-white truncate">
                      {activeProduct.name}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#0B0B0D] rounded-lg p-3 border border-zinc-800">
                    <div className="text-zinc-400">Initial Deposit ({depositPercent}%)</div>
                    <div className="font-mono text-base font-bold text-[#D4AF37] tabular-nums mt-0.5">
                      {formatNaira(initialDeposit)}
                    </div>
                  </div>
                  <div className="bg-[#0B0B0D] rounded-lg p-3 border border-zinc-800">
                    <div className="text-zinc-400">
                      Per {frequency === 'daily' ? 'Day' : frequency === 'weekly' ? 'Week' : 'Month'} ({durationCount}x)
                    </div>
                    <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
                      {formatNaira(installmentAmount)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/checkout?mode=save_to_buy&productId=${encodeURIComponent(
                        activeProduct.id
                      )}&freq=${frequency}&count=${durationCount}&dep=${depositPercent}`
                    )
                  }
                  className="w-full py-3 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-sm font-semibold hover:bg-[#E5C354] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  Continue to Create This Plan
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Interactive Configurator + Product Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#111113]">
              Customize Payment Schedule
            </h2>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-zinc-700">Selected Appliance</label>
              <select
                value={activeProduct?.id || ''}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm bg-white focus:outline-none focus:border-[#D4AF37]"
              >
                {eligibleProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatNaira(p.price)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-zinc-700">Payment Frequency</label>
              <div className="grid grid-cols-3 gap-2">
                {(['daily', 'weekly', 'monthly'] as InstallmentFrequency[]).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => handleFrequencyChange(freq)}
                    className={`py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                      frequency === freq
                        ? 'bg-[#111113] text-[#D4AF37]'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-zinc-700">
                Number of Installments
              </label>
              <div className="grid grid-cols-4 gap-2">
                {durationOptions.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setDurationCount(count)}
                    className={`py-2 rounded-lg text-xs font-mono font-semibold cursor-pointer transition-colors ${
                      durationCount === count
                        ? 'bg-[#D4AF37] text-[#0B0B0D]'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {count}x
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-zinc-700">
                Initial Deposit ({depositPercent}%)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[10, 20, 30, 40].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDepositPercent(pct)}
                    className={`py-2 rounded-lg text-xs font-mono font-semibold cursor-pointer transition-colors ${
                      depositPercent === pct
                        ? 'bg-[#111113] text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Clickable Eligible Products */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {eligibleProducts.slice(0, 8).map((p) => {
              const isSelected = activeProduct?.id === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`bg-white rounded-xl border p-4 flex items-center gap-4 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/25'
                      : 'border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <div className="w-24 h-20 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                    <ProductImage src={p.imageUrl} alt={p.name} category={p.category} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[11px] text-zinc-500">
                      {p.brand} · {p.category}
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[#111113] line-clamp-2">
                      {p.name}
                    </h3>
                    <div className="font-mono text-sm font-bold text-[#111113] tabular-nums">
                      {formatNaira(p.price)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

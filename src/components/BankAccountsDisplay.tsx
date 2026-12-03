import { useState } from 'react';
import { Building2, Check, Copy } from 'lucide-react';
import { BANK_ACCOUNTS, BankName } from '../types/store';

interface BankAccountsDisplayProps {
  selectedBank: BankName;
  onSelectBank: (bank: BankName) => void;
}

export function BankAccountsDisplay({ selectedBank, onSelectBank }: BankAccountsDisplayProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (e: React.MouseEvent, id: string, accountNumber: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback for restricted clipboard permissions
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-bold text-[#111113]">
          Select Official Business Bank Account for Transfer
        </h3>
        <span className="text-xs text-zinc-500">Both accounts active 24/7</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {BANK_ACCOUNTS.map((acct) => {
          const isSelected = selectedBank === acct.bankName;
          const isCopied = copiedId === acct.id;

          return (
            <div
              key={acct.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectBank(acct.bankName)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectBank(acct.bankName);
                }
              }}
              className={`rounded-xl border p-4 transition-all cursor-pointer text-left ${
                isSelected
                  ? 'bg-[#0B0B0D] text-white border-[#D4AF37] ring-2 ring-[#D4AF37]/30'
                  : 'bg-white text-[#111113] border-zinc-200 hover:border-zinc-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    isSelected ? 'text-[#D4AF37]' : 'text-[#9A7414]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  {acct.label} · {acct.bankName}
                </span>
                {isSelected && (
                  <span className="text-[11px] font-semibold text-[#D4AF37]">Selected</span>
                )}
              </div>

              <div className={`text-xs ${isSelected ? 'text-zinc-300' : 'text-zinc-600'}`}>
                Account Name: <strong className={isSelected ? 'text-white' : 'text-[#111113]'}>{acct.accountName}</strong>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 pt-2.5 border-t border-zinc-700/30">
                <div>
                  <div className={`text-[11px] ${isSelected ? 'text-zinc-400' : 'text-zinc-500'}`}>
                    Account Number
                  </div>
                  <div className="font-mono text-lg font-bold tracking-wider tabular-nums">
                    {acct.accountNumber}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleCopy(e, acct.id, acct.accountNumber)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isCopied
                      ? 'bg-emerald-600 text-white'
                      : isSelected
                      ? 'bg-[#D4AF37] text-[#0B0B0D] hover:bg-[#E5C354]'
                      : 'bg-zinc-100 text-[#111113] hover:bg-zinc-200'
                  }`}
                >
                  {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {isCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Truck, ChevronDown } from 'lucide-react';
import { getDeliveryMarkup } from '@/lib/delivery-markups';

function formatPrice(n: number | null): string {
  return n === null ? '—' : `$${n.toFixed(2)}`;
}

export default function DeliveryMarkupBanner({ restaurantId }: { restaurantId: string }) {
  const markup = getDeliveryMarkup(restaurantId);
  const [expanded, setExpanded] = useState(false);

  if (!markup) return null;

  return (
    <div className="px-5 pt-4">
      <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.08] p-3.5">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center gap-2 text-left cursor-pointer"
        >
          <Truck size={15} className="text-amber-400 shrink-0" />
          <span className="text-sm font-semibold text-amber-100">
            {markup.platform} prices vs in-store
          </span>
          <span className="ml-auto text-xs text-amber-300/80">
            {expanded ? 'Hide' : 'Show'} item-by-item
          </span>
          <ChevronDown
            size={14}
            className={`text-amber-300 transition-transform ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{markup.note}</p>

        {expanded && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-zinc-400 border-b border-amber-400/20">
                  <th className="py-1.5 pr-2 font-medium">Item</th>
                  <th className="py-1.5 pr-2 font-medium text-right">In-store</th>
                  <th className="py-1.5 pr-2 font-medium text-right">{markup.platform}</th>
                  <th className="py-1.5 font-medium text-right">Markup</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {markup.items.map((m) => (
                  <tr key={m.item}>
                    <td className="py-1.5 pr-2 text-zinc-200">{m.item}</td>
                    <td className="py-1.5 pr-2 text-right font-mono-num text-zinc-300">
                      {formatPrice(m.inStorePrice)}
                    </td>
                    <td className="py-1.5 pr-2 text-right font-mono-num text-zinc-300">
                      {m.deliveryPrice === null ? (
                        <span className="text-zinc-500">not listed</span>
                      ) : (
                        formatPrice(m.deliveryPrice)
                      )}
                    </td>
                    <td className="py-1.5 text-right font-mono-num font-semibold text-amber-300">
                      {m.markupPct === null ? '—' : `+${m.markupPct.toFixed(1)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] text-zinc-500">
              Verified {markup.collectedAt}; pre-tax menu prices, before delivery fees.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

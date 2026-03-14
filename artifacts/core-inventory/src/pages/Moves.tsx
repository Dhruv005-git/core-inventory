import { useState } from "react";
import { useGetMoves } from "@workspace/api-client-react";
import { History, Loader2, ArrowDownToLine, ArrowUpFromLine, ArrowRightLeft, Settings2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

export function Moves() {
  const { data, isLoading } = useGetMoves({ limit: 100 });

  const getMoveIcon = (type: string) => {
    switch (type) {
      case 'receipt': return <ArrowDownToLine className="w-4 h-4 text-emerald-500" />;
      case 'delivery': return <ArrowUpFromLine className="w-4 h-4 text-amber-500" />;
      case 'transfer': return <ArrowRightLeft className="w-4 h-4 text-purple-500" />;
      case 'adjustment': return <Settings2 className="w-4 h-4 text-slate-500" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-display font-semibold flex items-center gap-2">
          <History className="w-6 h-6 text-primary" /> Movement Ledger
        </h2>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-medium">Date</th>
                  <th className="px-6 py-4 font-medium">Operation</th>
                  <th className="px-6 py-4 font-medium">Product</th>
                  <th className="px-6 py-4 font-medium">From &rarr; To</th>
                  <th className="px-6 py-4 font-medium text-right">Quantity</th>
                  <th className="px-6 py-4 font-medium">Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {data?.data.map((move) => (
                  <tr key={move.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">{formatDate(move.createdAt)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 capitalize font-medium">
                        {getMoveIcon(move.operationType)}
                        {move.operationType}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium">{move.productName}</div>
                      <div className="text-xs text-muted-foreground font-mono">{move.sku}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-muted-foreground max-w-[120px] truncate" title={move.fromLocationName || "External"}>{move.fromLocationName || "External"}</span>
                        <span className="text-border">&rarr;</span>
                        <span className="font-medium max-w-[120px] truncate" title={move.toLocationName || "External"}>{move.toLocationName || "External"}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-medium">
                      <span className={move.operationType === 'receipt' ? 'text-emerald-600' : move.operationType === 'delivery' ? 'text-amber-600' : ''}>
                        {move.operationType === 'receipt' ? '+' : move.operationType === 'delivery' ? '-' : ''}{move.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{move.reference || '-'}</td>
                  </tr>
                ))}
                {(!data?.data || data.data.length === 0) && (
                  <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No movements recorded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

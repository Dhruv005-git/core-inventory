import { useGetDashboard } from "@workspace/api-client-react";
import { Package, Box, ArrowDownToLine, ArrowUpFromLine, ArrowRightLeft, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import { formatCurrency, formatDate } from "@/lib/utils";

export function Dashboard() {
  const { data, isLoading, error } = useGetDashboard();

  if (isLoading) return <div className="p-8 animate-pulse flex space-x-4"><div className="h-10 bg-muted rounded w-1/4"></div></div>;
  if (error || !data) return <div className="p-8 text-destructive">Failed to load dashboard</div>;

  const metrics = [
    { title: "Total Products", value: data.totalProducts, icon: Package, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Low Stock Items", value: data.lowStockItems, icon: AlertCircle, color: "text-red-500", bg: "bg-red-500/10" },
    { title: "Pending Receipts", value: data.pendingReceipts, icon: ArrowDownToLine, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { title: "Pending Deliveries", value: data.pendingDeliveries, icon: ArrowUpFromLine, color: "text-amber-500", bg: "bg-amber-500/10" },
    { title: "Internal Transfers", value: data.internalTransfers, icon: ArrowRightLeft, color: "text-purple-500", bg: "bg-purple-500/10" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {metrics.map((m, i) => (
          <motion.div
            key={m.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-card p-6 rounded-2xl shadow-sm border border-border/50 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${m.bg}`}>
                <m.icon className={`w-6 h-6 ${m.color}`} />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">{m.title}</p>
              <h3 className="text-3xl font-display font-bold text-foreground">{m.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-6">
            <h3 className="text-lg font-display font-semibold mb-4">Recent Movements</h3>
            {data.recentMoves.length === 0 ? (
              <p className="text-muted-foreground text-sm py-8 text-center bg-muted/20 rounded-xl border border-dashed border-border">No recent movements found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/50 rounded-t-xl">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-xl">Product</th>
                      <th className="px-4 py-3">Operation</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3 rounded-tr-xl">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentMoves.map((move) => (
                      <tr key={move.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground">{move.productName} <span className="text-muted-foreground font-normal text-xs ml-2">{move.sku}</span></td>
                        <td className="px-4 py-3 capitalize">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                            move.operationType === 'receipt' ? 'bg-emerald-50 text-emerald-700' :
                            move.operationType === 'delivery' ? 'bg-amber-50 text-amber-700' :
                            move.operationType === 'transfer' ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {move.operationType}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono">{move.quantity}</td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(move.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-6 border-t-4 border-t-red-500">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <h3 className="text-lg font-display font-semibold">Low Stock Alerts</h3>
            </div>
            {data.lowStockProducts.length === 0 ? (
              <p className="text-muted-foreground text-sm py-6 text-center">Stock levels look good</p>
            ) : (
              <div className="space-y-4">
                {data.lowStockProducts.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-red-500/5 rounded-xl border border-red-500/10">
                    <div>
                      <p className="font-medium text-sm text-foreground">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">{item.locationName}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-bold text-red-600">{item.quantity} {item.unitOfMeasure}</p>
                      <p className="text-xs text-red-500/70">Min: {item.lowStockThreshold}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

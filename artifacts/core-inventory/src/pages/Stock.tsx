import { useState } from "react";
import { useGetStock, useGetWarehouses } from "@workspace/api-client-react";
import { Box, Loader2, Search, Filter } from "lucide-react";

export function Stock() {
  const [warehouseId, setWarehouseId] = useState<number | undefined>(undefined);
  const [lowStock, setLowStock] = useState(false);
  const { data, isLoading } = useGetStock({ warehouseId, lowStock, limit: 100 });
  const { data: warehouses } = useGetWarehouses();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-display font-semibold flex items-center gap-2">
          <Box className="w-6 h-6 text-primary" /> Stock Overview
        </h2>
        <div className="flex items-center gap-4 bg-card p-1.5 rounded-xl border border-border shadow-sm">
          <div className="flex items-center gap-2 px-3 border-r border-border">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <select 
              className="bg-transparent text-sm outline-none font-medium py-1"
              onChange={(e) => setWarehouseId(e.target.value ? parseInt(e.target.value) : undefined)}
            >
              <option value="">All Warehouses</option>
              {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 px-3 text-sm font-medium cursor-pointer">
            <input 
              type="checkbox" 
              checked={lowStock} 
              onChange={(e) => setLowStock(e.target.checked)}
              className="rounded text-primary focus:ring-primary" 
            />
            Low Stock Only
          </label>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium">Product / SKU</th>
                <th className="px-6 py-4 font-medium">Category</th>
                <th className="px-6 py-4 font-medium">Location</th>
                <th className="px-6 py-4 font-medium text-right">Quantity</th>
                <th className="px-6 py-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {data?.data.map((item) => (
                <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-foreground">{item.productName}</div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">{item.sku}</div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">{item.category}</td>
                  <td className="px-6 py-4">
                    <div className="text-foreground">{item.locationName}</div>
                    <div className="text-xs text-muted-foreground">{item.warehouseName}</div>
                  </td>
                  <td className="px-6 py-4 text-right font-mono font-medium text-base">
                    {item.quantity} <span className="text-xs text-muted-foreground font-sans ml-1">{item.unitOfMeasure}</span>
                  </td>
                  <td className="px-6 py-4">
                    {item.isLowStock ? (
                      <span className="px-2.5 py-1 bg-red-50 text-red-700 text-xs font-medium rounded-full border border-red-200">Low Stock (Min {item.lowStockThreshold})</span>
                    ) : (
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-full border border-emerald-200">In Stock</span>
                    )}
                  </td>
                </tr>
              ))}
              {(!data?.data || data.data.length === 0) && (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No stock records found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

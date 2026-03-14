import { useState } from "react";
import { useGetDeliveries, useValidateDelivery, useGetLocations, useGetProducts, useCreateDelivery, DeliveryInput } from "@workspace/api-client-react";
import { Plus, CheckCircle, Loader2, ArrowUpFromLine } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { motion } from "framer-motion";

export function Deliveries() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data, isLoading } = useGetDeliveries();
  const queryClient = useQueryClient();
  const validateMutation = useValidateDelivery();

  const handleValidate = async (id: number) => {
    if (confirm("Validate this delivery? Stock will be deduced immediately.")) {
      try {
        await validateMutation.mutateAsync({ id });
        queryClient.invalidateQueries({ queryKey: ["/api/deliveries"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stock"] });
      } catch (e: any) {
        alert(e.message || "Failed to validate. Check stock levels.");
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-display font-semibold">Outgoing Deliveries</h2>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-xl font-medium shadow-sm hover:bg-amber-700 transition-all">
          <Plus className="w-4 h-4" /> Create Delivery
        </button>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        {isLoading ? <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div> : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4">Reference</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Source Loc.</th>
                <th className="px-6 py-4">Items</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {data?.data.map((doc) => (
                <tr key={doc.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 font-mono font-medium">{doc.reference}</td>
                  <td className="px-6 py-4">{doc.customer}</td>
                  <td className="px-6 py-4 text-muted-foreground">{doc.sourceLocationName}</td>
                  <td className="px-6 py-4">{doc.items.reduce((acc, i) => acc + i.quantity, 0)} units</td>
                  <td className="px-6 py-4"><StatusBadge status={doc.status} /></td>
                  <td className="px-6 py-4 text-muted-foreground">{formatDate(doc.createdAt)}</td>
                  <td className="px-6 py-4 text-right">
                    {doc.status !== 'done' && doc.status !== 'cancelled' && (
                      <button onClick={() => handleValidate(doc.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors font-medium text-xs">
                        <CheckCircle className="w-3.5 h-3.5" /> Validate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {(!data?.data || data.data.length === 0) && (
                <tr><td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">No deliveries found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
      {isModalOpen && <DeliveryModal onClose={() => setIsModalOpen(false)} />}
    </div>
  );
}

function DeliveryModal({ onClose }: { onClose: () => void }) {
  const { data: locations } = useGetLocations();
  const { data: productsData } = useGetProducts({ limit: 100 });
  const [formData, setFormData] = useState<DeliveryInput>({ customer: "", sourceLocationId: 0, items: [], status: "draft" });
  const createMutation = useCreateDelivery();
  const queryClient = useQueryClient();

  const addItem = () => setFormData(prev => ({ ...prev, items: [...prev.items, { productId: 0, quantity: 1 }] }));
  const updateItem = (index: number, field: string, value: number) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData(prev => ({ ...prev, items: newItems }));
  };
  const removeItem = (index: number) => setFormData(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.items.length === 0) return alert("Add at least one item");
    await createMutation.mutateAsync({ data: formData });
    queryClient.invalidateQueries({ queryKey: ["/api/deliveries"] });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-card w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl shadow-2xl border border-border">
        <div className="px-6 py-4 border-b border-border bg-muted/30 flex justify-between">
          <h3 className="font-display font-semibold text-lg flex items-center gap-2"><ArrowUpFromLine className="w-5 h-5 text-amber-500"/> New Delivery</h3>
          <button onClick={onClose}>&times;</button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          <form id="delivery-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Customer *</label>
                <input required value={formData.customer} onChange={e => setFormData({...formData, customer: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:border-amber-500" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Source Location *</label>
                <select required value={formData.sourceLocationId || ""} onChange={e => setFormData({...formData, sourceLocationId: parseInt(e.target.value)})} className="w-full px-3 py-2 border rounded-lg outline-none focus:border-amber-500">
                  <option value="" disabled>Select source location</option>
                  {locations?.map(l => <option key={l.id} value={l.id}>{l.warehouseName} - {l.name}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium">Products to pick</label>
                <button type="button" onClick={addItem} className="text-xs font-medium text-amber-600 hover:text-amber-700 bg-amber-50 px-2 py-1 rounded">
                  + Add Product
                </button>
              </div>
              {formData.items.map((item, index) => (
                <div key={index} className="flex gap-3 items-end bg-muted/30 p-3 rounded-lg border border-border/50">
                  <div className="flex-1 space-y-1">
                    <label className="text-xs text-muted-foreground">Product</label>
                    <select required value={item.productId || ""} onChange={e => updateItem(index, 'productId', parseInt(e.target.value))} className="w-full px-2 py-1.5 text-sm border rounded bg-background">
                      <option value="" disabled>Select product</option>
                      {productsData?.data.map(p => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
                    </select>
                  </div>
                  <div className="w-24 space-y-1">
                    <label className="text-xs text-muted-foreground">Qty</label>
                    <input type="number" required min="1" value={item.quantity} onChange={e => updateItem(index, 'quantity', parseInt(e.target.value))} className="w-full px-2 py-1.5 text-sm border rounded bg-background" />
                  </div>
                  <button type="button" onClick={() => removeItem(index)} className="p-2 text-destructive hover:bg-destructive/10 rounded mb-0.5">&times;</button>
                </div>
              ))}
            </div>
          </form>
        </div>
        <div className="px-6 py-4 border-t border-border flex justify-end gap-3 bg-muted/10">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-muted-foreground hover:bg-muted rounded-lg">Cancel</button>
          <button form="delivery-form" type="submit" disabled={createMutation.isPending} className="px-4 py-2 text-sm bg-amber-600 text-white rounded-lg hover:bg-amber-700">
            {createMutation.isPending ? "Saving..." : "Create Draft"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

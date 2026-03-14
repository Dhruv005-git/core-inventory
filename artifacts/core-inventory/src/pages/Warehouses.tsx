import { useState } from "react";
import { useGetWarehouses, useCreateWarehouse, useDeleteWarehouse, WarehouseInput } from "@workspace/api-client-react";
import { Plus, Trash2, Loader2, MapPin, Warehouse } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate } from "@/lib/utils";
import { motion } from "framer-motion";

export function Warehouses() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data: warehouses, isLoading } = useGetWarehouses();
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteWarehouse();

  const handleDelete = async (id: number) => {
    if (confirm("Delete this warehouse? This may fail if it has locations.")) {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ["/api/warehouses"] });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-display font-semibold">Warehouses</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl font-medium shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Warehouse
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {warehouses?.map((w) => (
            <div key={w.id} className="bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => handleDelete(w.id)} className="p-2 bg-destructive/10 text-destructive rounded-lg hover:bg-destructive hover:text-white transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-4">
                <Warehouse className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{w.name}</h3>
              <div className="flex items-start gap-2 text-muted-foreground text-sm mb-4">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{w.address || "No address provided"}</span>
              </div>
              <div className="pt-4 border-t border-border mt-auto text-xs text-muted-foreground">
                Added {formatDate(w.createdAt)}
              </div>
            </div>
          ))}
          {warehouses?.length === 0 && (
            <div className="col-span-full py-12 text-center border-2 border-dashed rounded-2xl text-muted-foreground">
              <Warehouse className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No warehouses configured yet.</p>
            </div>
          )}
        </div>
      )}

      {isModalOpen && <WarehouseModal onClose={() => setIsModalOpen(false)} />}
    </div>
  );
}

function WarehouseModal({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState<WarehouseInput>({ name: "", address: "" });
  const createMutation = useCreateWarehouse();
  const queryClient = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createMutation.mutateAsync({ data: formData });
    queryClient.invalidateQueries({ queryKey: ["/api/warehouses"] });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-card w-full max-w-md rounded-2xl shadow-2xl border border-border">
        <div className="px-6 py-4 border-b border-border bg-muted/30">
          <h3 className="font-display font-semibold text-lg">Add Warehouse</h3>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Name *</label>
            <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-lg focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Main HQ" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Address</label>
            <textarea rows={3} value={formData.address || ""} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-lg focus:ring-2 focus:ring-primary/20 outline-none" placeholder="123 Storage Lane..." />
          </div>
          <div className="flex justify-end gap-3 pt-4 mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted rounded-lg">Cancel</button>
            <button type="submit" disabled={createMutation.isPending} className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex items-center gap-2">
              {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Save
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

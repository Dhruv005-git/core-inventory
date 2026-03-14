import { useState } from "react";
import { useGetLocations, useGetWarehouses, useCreateLocation, useDeleteLocation, LocationInput } from "@workspace/api-client-react";
import { Plus, Trash2, Loader2, MapPin } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDate } from "@/lib/utils";
import { motion } from "framer-motion";

export function Locations() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data: locations, isLoading } = useGetLocations();
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteLocation();

  const handleDelete = async (id: number) => {
    if (confirm("Delete this location?")) {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-display font-semibold">Locations</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl font-medium shadow-sm hover:-translate-y-0.5 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Location
        </button>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium">Name</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">Warehouse</th>
                <th className="px-6 py-4 font-medium">Created</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {locations?.map((loc) => (
                <tr key={loc.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 font-medium flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" /> {loc.name}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full bg-secondary text-xs font-medium uppercase tracking-wider">
                      {loc.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">{loc.warehouseName}</td>
                  <td className="px-6 py-4 text-muted-foreground">{formatDate(loc.createdAt)}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => handleDelete(loc.id)} className="p-2 text-muted-foreground hover:text-destructive transition-colors rounded-lg hover:bg-destructive/10">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {(!locations || locations.length === 0) && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No locations defined.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
      {isModalOpen && <LocationModal onClose={() => setIsModalOpen(false)} />}
    </div>
  );
}

function LocationModal({ onClose }: { onClose: () => void }) {
  const { data: warehouses } = useGetWarehouses();
  const [formData, setFormData] = useState<LocationInput>({ 
    warehouseId: 0, name: "", type: "rack" 
  });
  const createMutation = useCreateLocation();
  const queryClient = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createMutation.mutateAsync({ data: formData });
    queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-card w-full max-w-md rounded-2xl shadow-2xl border border-border">
        <div className="px-6 py-4 border-b border-border bg-muted/30">
          <h3 className="font-display font-semibold text-lg">Add Location</h3>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Warehouse *</label>
            <select required value={formData.warehouseId || ""} onChange={e => setFormData({...formData, warehouseId: parseInt(e.target.value)})} className="w-full px-3 py-2 bg-background border rounded-lg outline-none">
              <option value="" disabled>Select a warehouse</option>
              {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Name *</label>
            <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-lg outline-none" placeholder="Row A - Shelf 1" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Type *</label>
            <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})} className="w-full px-3 py-2 bg-background border rounded-lg outline-none">
              <option value="rack">Rack</option>
              <option value="shelf">Shelf</option>
              <option value="production">Production Area</option>
              <option value="dispatch">Dispatch Area</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted rounded-lg">Cancel</button>
            <button type="submit" disabled={createMutation.isPending || !formData.warehouseId} className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex items-center gap-2">
              {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Save
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

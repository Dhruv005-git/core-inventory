import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, PackageSearch, TrendingUp, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const adjustmentSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  locationId: z.string().min(1, "Location is required"),
  newQuantity: z.string().min(1, "Quantity is required"),
  reason: z.string().optional(),
});
type AdjustmentForm = z.infer<typeof adjustmentSchema>;

const fetchProducts = async () => {
  const res = await fetch("/api/products?limit=100");
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
};
const fetchLocations = async () => {
  const res = await fetch("/api/locations");
  if (!res.ok) throw new Error("Failed to fetch locations");
  return res.json();
};
const fetchAdjustments = async (page: number) => {
  const res = await fetch(`/api/adjustments?page=${page}&limit=20`);
  if (!res.ok) throw new Error("Failed to fetch adjustments");
  return res.json();
};

export function Adjustments() {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: adjustmentsData, isLoading } = useQuery({
    queryKey: ["adjustments", page],
    queryFn: () => fetchAdjustments(page),
  });
  const { data: productsData } = useQuery({ queryKey: ["products-all"], queryFn: fetchProducts });
  const { data: locations } = useQuery({ queryKey: ["locations"], queryFn: fetchLocations });

  const form = useForm<AdjustmentForm>({ resolver: zodResolver(adjustmentSchema) });

  const createMutation = useMutation({
    mutationFn: async (data: AdjustmentForm) => {
      const res = await fetch("/api/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: parseInt(data.productId),
          locationId: parseInt(data.locationId),
          newQuantity: parseFloat(data.newQuantity),
          reason: data.reason || null,
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message); }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Adjustment created", description: "Stock updated successfully." });
      queryClient.invalidateQueries({ queryKey: ["adjustments"] });
      queryClient.invalidateQueries({ queryKey: ["stock"] });
      setOpen(false);
      form.reset();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const adjustments = adjustmentsData?.data || [];
  const total = adjustmentsData?.total || 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Inventory Adjustments</h1>
          <p className="text-sm text-muted-foreground mt-1">Reconcile physical stock with system records</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Adjustment
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead>Reference</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Previous Qty</TableHead>
              <TableHead>New Qty</TableHead>
              <TableHead>Difference</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : adjustments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12">
                  <PackageSearch className="h-10 w-10 mx-auto mb-2 text-muted-foreground/50" />
                  <p className="text-muted-foreground">No adjustments found</p>
                </TableCell>
              </TableRow>
            ) : adjustments.map((adj: any) => (
              <TableRow key={adj.id} className="hover:bg-muted/30">
                <TableCell className="font-mono text-xs font-medium">{adj.reference}</TableCell>
                <TableCell>
                  <div className="font-medium">{adj.productName}</div>
                  <div className="text-xs text-muted-foreground">{adj.sku}</div>
                </TableCell>
                <TableCell className="text-sm">{adj.locationName}</TableCell>
                <TableCell className="text-sm tabular-nums">{adj.previousQuantity}</TableCell>
                <TableCell className="text-sm tabular-nums">{adj.newQuantity}</TableCell>
                <TableCell>
                  <span className={`flex items-center gap-1 text-sm font-medium tabular-nums ${adj.difference >= 0 ? "text-emerald-500" : "text-destructive"}`}>
                    {adj.difference >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                    {adj.difference >= 0 ? "+" : ""}{adj.difference}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{adj.reason || "—"}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{format(new Date(adj.createdAt), "MMM d, yyyy")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {page} of {totalPages} ({total} total)</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Inventory Adjustment</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(d => createMutation.mutate(d))} className="space-y-4">
            <div>
              <Label>Product</Label>
              <Select onValueChange={v => form.setValue("productId", v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select product..." />
                </SelectTrigger>
                <SelectContent>
                  {(productsData?.data || []).map((p: any) => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.name} <span className="text-muted-foreground ml-1">({p.sku})</span></SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.productId && <p className="text-xs text-destructive mt-1">{form.formState.errors.productId.message}</p>}
            </div>
            <div>
              <Label>Location</Label>
              <Select onValueChange={v => form.setValue("locationId", v)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select location..." />
                </SelectTrigger>
                <SelectContent>
                  {(locations || []).map((l: any) => (
                    <SelectItem key={l.id} value={String(l.id)}>{l.name} <span className="text-muted-foreground ml-1">({l.warehouseName})</span></SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.locationId && <p className="text-xs text-destructive mt-1">{form.formState.errors.locationId.message}</p>}
            </div>
            <div>
              <Label>Actual (Counted) Quantity</Label>
              <Input type="number" min={0} step="any" className="mt-1" {...form.register("newQuantity")} placeholder="Enter counted quantity" />
              {form.formState.errors.newQuantity && <p className="text-xs text-destructive mt-1">{form.formState.errors.newQuantity.message}</p>}
            </div>
            <div>
              <Label>Reason <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Textarea className="mt-1" {...form.register("reason")} placeholder="Explain why the adjustment is needed..." />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setOpen(false); form.reset(); }}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create Adjustment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

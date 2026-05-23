"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Package, 
  Database, 
  Warehouse, 
  Zap, 
  AlertTriangle,
  RefreshCw,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  Hexagon
} from "lucide-react";

interface WarehouseInfo {
  id: string;
  code: string;
  name: string;
  address: string | null;
}

interface StockLevel {
  warehouse: WarehouseInfo;
  totalQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  price: string;
  inventories: StockLevel[];
}

export default function CatalogPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedWarehouse, setSelectedWarehouse] = useState<{ [productId: string]: string }>({});
  const [reserveQuantity, setReserveQuantity] = useState<{ [productId: string]: number }>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Query catalog data
  const { data: products, isLoading, isError, refetch, isRefetching } = useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await fetch("/api/products");
      if (!res.ok) throw new Error("Failed to load products");
      return res.json();
    },
  });

  // 2. Mutation to reserve units
  const reserveMutation = useMutation({
    mutationFn: async ({ 
      productId, 
      warehouseId, 
      quantity 
    }: { 
      productId: string; 
      warehouseId: string; 
      quantity: number; 
    }) => {
      setErrorMsg(null);
      
      const idempotencyKey = `reserve-${productId}-${warehouseId}-${Date.now()}`;
      
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({ productId, warehouseId, quantity }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Reservation failed");
      }
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      router.push(`/reservation/${data.reservation.id}`);
    },
    onError: (err: any) => {
      setErrorMsg(err.message);
    },
  });

  const handleReserve = (productId: string) => {
    const warehouseId = selectedWarehouse[productId];
    const qty = reserveQuantity[productId] || 1;

    if (!warehouseId) {
      setErrorMsg("Please select a source warehouse to reserve inventory.");
      return;
    }

    reserveMutation.mutate({ productId, warehouseId, quantity: qty });
  };

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
      {/* Brand Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-8 mb-12 border-b border-white/10 relative">
        <div className="absolute -top-10 left-0 w-32 h-32 bg-violet-500/20 rounded-full blur-[60px] pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-cyan-400 font-mono text-sm font-semibold tracking-wider uppercase mb-2">
            <Zap className="w-4 h-4 animate-pulse text-cyan-400" />
            Quantum Fulfillment Network
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-violet-200 to-cyan-300">
            Allo Hub
          </h1>
          <p className="text-slate-400 text-sm mt-2 max-w-xl">
            Real-time multi-warehouse catalog with high-frequency concurrency locks protecting your allocations.
          </p>
        </div>

        {/* Global actions and connection indicators */}
        <div className="flex flex-wrap items-center gap-4 relative z-10">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-mono font-medium backdrop-blur-md">
            <ShieldCheck className="w-3.5 h-3.5" />
            SECURE LINK ACTIVE
          </div>

          <button
            onClick={() => refetch()}
            disabled={isLoading || isRefetching}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:border-violet-500/30 transition-all duration-300 text-sm font-medium text-slate-200 disabled:opacity-50 backdrop-blur-md"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? "animate-spin" : ""}`} />
            {isRefetching ? "Syncing..." : "Sync Data"}
          </button>
        </div>
      </header>

      {/* Global error alert */}
      {errorMsg && (
        <div className="mb-8 p-4 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/30 flex gap-3 text-fuchsia-300 text-sm animate-fade-in backdrop-blur-md shadow-[0_0_20px_rgba(217,70,239,0.1)]">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1">
            <span className="font-semibold text-fuchsia-200">System Error:</span> {errorMsg}
          </div>
          <button 
            onClick={() => setErrorMsg(null)}
            className="text-fuchsia-400 hover:text-fuchsia-200 font-medium font-mono text-xs px-2 py-0.5 rounded border border-fuchsia-500/30 bg-fuchsia-950/40 transition-colors"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-[280px] rounded-3xl bg-slate-800/30 border border-white/5 animate-pulse backdrop-blur-xl" />
          ))}
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div className="py-24 text-center relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-rose-500/20 rounded-full blur-[60px] pointer-events-none" />
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4 relative z-10" />
          <h3 className="text-xl font-bold text-slate-100 relative z-10">Network Desync</h3>
          <p className="text-slate-400 mt-2 max-w-md mx-auto relative z-10">
            Unable to connect to quantum storage nodes. Please check active uplinks.
          </p>
          <button 
            onClick={() => refetch()} 
            className="mt-6 px-6 py-2.5 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-slate-600 text-white font-medium transition-all relative z-10 shadow-lg"
          >
            Reconnect
          </button>
        </div>
      )}

      {/* Catalog Grid */}
      {products && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {products.map((product) => {
            const selectedWhId = selectedWarehouse[product.id] || "";
            const currentQty = reserveQuantity[product.id] || 1;
            
            const selectedStock = product.inventories.find(
              (inv) => inv.warehouse.id === selectedWhId
            );

            return (
              <div
                key={product.id}
                className="group relative flex flex-col rounded-3xl bg-slate-900/40 hover:bg-slate-800/50 backdrop-blur-xl border border-white/10 hover:border-violet-500/30 transition-all duration-500 overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.4)]"
              >
                {/* Visual Accent */}
                <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-violet-500/0 via-cyan-400/60 to-violet-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute -inset-1 bg-gradient-to-r from-violet-500/10 to-cyan-400/10 rounded-3xl blur opacity-0 group-hover:opacity-100 transition duration-500 pointer-events-none" />
                
                {/* Content */}
                <div className="p-6 sm:p-8 flex-1 flex flex-col relative z-10">
                  {/* Title and SKU */}
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <div>
                      <span className="inline-block font-mono text-[10px] font-bold text-cyan-300 border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 rounded uppercase tracking-wider mb-3 shadow-[0_0_10px_rgba(34,211,238,0.2)]">
                        {product.sku}
                      </span>
                      <h3 className="text-xl font-bold text-slate-50 tracking-tight leading-snug group-hover:text-white transition-colors">
                        {product.name}
                      </h3>
                    </div>
                    <span className="text-2xl font-black font-mono text-violet-400 group-hover:text-violet-300 transition-colors drop-shadow-[0_0_8px_rgba(139,92,246,0.4)]">
                      ${parseFloat(product.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-slate-400 text-sm leading-relaxed mb-6 flex-grow">
                    {product.description || "No description provided."}
                  </p>

                  {/* Warehouse stocks display */}
                  <div className="mb-6 bg-black/40 rounded-2xl border border-white/5 p-5 backdrop-blur-sm">
                    <h4 className="flex items-center gap-2 text-xs font-bold text-slate-300 font-mono tracking-wider uppercase mb-4 border-b border-white/5 pb-3">
                      <Hexagon className="w-4 h-4 text-violet-400" />
                      Storage Nodes
                    </h4>
                    
                    <div className="space-y-3">
                      {product.inventories.map((stock) => {
                        const isSelectable = stock.availableQuantity > 0;
                        const isChosen = selectedWhId === stock.warehouse.id;
                        
                        let availabilityColor = "text-cyan-400 bg-cyan-500/10 border-cyan-500/20";
                        if (stock.availableQuantity === 0) {
                          availabilityColor = "text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/20";
                        } else if (stock.availableQuantity < 5) {
                          availabilityColor = "text-amber-400 bg-amber-500/10 border-amber-500/20";
                        }

                        return (
                          <div 
                            key={stock.warehouse.id}
                            onClick={() => isSelectable && setSelectedWarehouse(prev => ({
                              ...prev,
                              [product.id]: stock.warehouse.id
                            }))}
                            className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 p-3 rounded-xl border transition-all duration-300 ${
                              !isSelectable 
                                ? "opacity-40 cursor-not-allowed border-transparent bg-white/[0.01]" 
                                : isChosen
                                  ? "bg-violet-500/10 border-violet-500/50 cursor-pointer shadow-[0_0_15px_rgba(139,92,246,0.15)] ring-1 ring-violet-500/20"
                                  : "bg-white/[0.02] hover:bg-white/[0.05] border-white/10 hover:border-white/20 cursor-pointer"
                            }`}
                          >
                            <div>
                              <div className="font-semibold text-sm text-slate-200">
                                {stock.warehouse.name}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                {stock.warehouse.code}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                              <div className="text-right">
                                <div className="text-xs text-slate-300 font-medium">
                                  <span className="font-mono text-white font-bold">{stock.availableQuantity}</span> Available
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                  Total: {stock.totalQuantity} (Reserved: {stock.reservedQuantity})
                                </div>
                              </div>

                              <span className={`text-[10px] font-bold px-2 py-1 border rounded uppercase tracking-wide ${availabilityColor}`}>
                                {stock.availableQuantity === 0 ? "Depleted" : stock.availableQuantity < 5 ? "Critical" : "Optimal"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions Section */}
                  <div className="mt-auto pt-5 border-t border-white/5 flex flex-col sm:flex-row gap-4 items-center">
                    {/* Quantity Select */}
                    <div className="flex items-center bg-black/50 border border-white/10 rounded-xl w-full sm:w-auto shadow-inner">
                      <button
                        disabled={currentQty <= 1}
                        onClick={() => setReserveQuantity(prev => ({
                          ...prev,
                          [product.id]: Math.max(1, currentQty - 1)
                        }))}
                        className="px-4 py-2.5 text-slate-400 hover:text-white disabled:opacity-30 transition font-black font-mono text-lg"
                      >
                        -
                      </button>
                      <span className="px-4 py-2.5 font-mono font-bold text-sm text-slate-100 w-12 text-center bg-white/5">
                        {currentQty}
                      </span>
                      <button
                        disabled={selectedStock ? currentQty >= selectedStock.availableQuantity : true}
                        onClick={() => setReserveQuantity(prev => ({
                          ...prev,
                          [product.id]: currentQty + 1
                        }))}
                        className="px-4 py-2.5 text-slate-400 hover:text-white disabled:opacity-30 transition font-black font-mono text-lg"
                      >
                        +
                      </button>
                    </div>

                    {/* Reserve Button */}
                    <button
                      onClick={() => handleReserve(product.id)}
                      disabled={!selectedWhId || reserveMutation.isPending}
                      className="w-full sm:flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold tracking-wide transition-all duration-300 bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 active:scale-[0.98] text-white shadow-[0_0_20px_rgba(139,92,246,0.3)] disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed disabled:shadow-none border border-white/10 overflow-hidden relative"
                    >
                      {/* Shine effect on button */}
                      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-[shimmer_1.5s_infinite]" />
                      
                      {reserveMutation.isPending ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin relative z-10" />
                          <span className="relative z-10">Acquiring Lock...</span>
                        </>
                      ) : (
                        <>
                          <Package className="w-4 h-4 relative z-10" />
                          <span className="relative z-10">{selectedWhId ? `Allocate ${currentQty} Unit(s)` : "Select Node"}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

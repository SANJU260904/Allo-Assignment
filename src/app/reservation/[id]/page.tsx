"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  ArrowLeft,
  CheckCircle,
  XCircle,
  AlertOctagon,
  RefreshCw,
  CreditCard,
  Trash2,
  Calendar,
  Sparkles,
  Zap,
  Hexagon
} from "lucide-react";

interface ReservationDetails {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  warehouseId: string;
  warehouseName: string;
  quantity: number;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
}

export default function CheckoutPage({ params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = use(paramsPromise);
  const router = useRouter();
  const reservationId = params.id;

  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isTimerExpired, setIsTimerExpired] = useState(false);
  const [successPayload, setSuccessPayload] = useState<{ message: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Fetch Reservation Details
  const { data: reservation, isLoading, isError, refetch } = useQuery<ReservationDetails>({
    queryKey: ["reservation", reservationId],
    queryFn: async () => {
      const res = await fetch(`/api/reservations/${reservationId}`);
      if (!res.ok) throw new Error("Failed to load reservation details");
      return res.json();
    },
    refetchInterval: (query) => {
      return query.state.data?.status === "PENDING" ? 6000 : false;
    }
  });

  // 2. Setup real-time countdown timer
  useEffect(() => {
    if (!reservation || reservation.status !== "PENDING") return;

    const calculateTimeLeft = () => {
      const expiry = new Date(reservation.expiresAt).getTime();
      const now = new Date().getTime();
      const diff = Math.max(0, Math.floor((expiry - now) / 1000));
      
      setTimeLeft(diff);

      if (diff <= 0) {
        setIsTimerExpired(true);
      }
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, [reservation]);

  // 3. Confirm Purchase Mutation
  const confirmMutation = useMutation({
    mutationFn: async () => {
      setErrorMsg(null);
      const idempotencyKey = `confirm-${reservationId}`;

      const res = await fetch(`/api/reservations/${reservationId}/confirm`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Confirmation failed");
      }
      return data;
    },
    onSuccess: (data) => {
      setSuccessPayload(data);
      refetch();
    },
    onError: (err: any) => {
      setErrorMsg(err.message);
      refetch(); 
    },
  });

  // 4. Release Reservation early Mutation
  const releaseMutation = useMutation({
    mutationFn: async () => {
      setErrorMsg(null);
      const res = await fetch(`/api/reservations/${reservationId}/release`, {
        method: "POST",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Release failed");
      }
      return data;
    },
    onSuccess: () => {
      router.push("/");
    },
    onError: (err: any) => {
      setErrorMsg(err.message);
    },
  });

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-24 relative z-10">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-cyan-500/20 rounded-full blur-[60px] pointer-events-none" />
        <RefreshCw className="w-10 h-10 text-cyan-400 animate-spin mb-4 relative z-10 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]" />
        <p className="text-slate-400 text-sm font-medium font-mono relative z-10">Resolving allocation checkout...</p>
      </div>
    );
  }

  if (isError || !reservation) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center py-24 px-4 text-center relative z-10">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-rose-500/10 rounded-full blur-[80px] pointer-events-none" />
        <AlertOctagon className="w-14 h-14 text-fuchsia-500 mb-4 relative z-10 drop-shadow-[0_0_15px_rgba(217,70,239,0.4)]" />
        <h3 className="text-2xl font-bold text-slate-50 relative z-10">Checkout Error</h3>
        <p className="text-slate-400 mt-2 max-w-md relative z-10">
          This session could not be retrieved. The quantum lock might not exist or may have been wiped.
        </p>
        <button
          onClick={() => router.push("/")}
          className="mt-8 px-6 py-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 hover:border-white/20 text-slate-200 transition-all text-sm font-semibold flex items-center gap-2 relative z-10"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Network
        </button>
      </div>
    );
  }

  const isPending = reservation.status === "PENDING" && !isTimerExpired;
  const isConfirmed = reservation.status === "CONFIRMED" || reservation.status === "COMPLETED";
  const isExpired = reservation.status === "EXPIRED" || isTimerExpired;
  const isCancelled = reservation.status === "CANCELLED";

  // Dynamic countdown color states
  let countdownColor = "text-cyan-400 border-cyan-500/20 bg-cyan-500/5 shadow-[0_0_15px_rgba(34,211,238,0.1)]";
  let countdownText = "text-cyan-400";
  if (timeLeft !== null) {
    if (timeLeft < 30) {
      countdownColor = "text-fuchsia-500 border-fuchsia-500/30 bg-fuchsia-500/5 animate-pulse shadow-[0_0_20px_rgba(217,70,239,0.2)]";
      countdownText = "text-fuchsia-400";
    } else if (timeLeft < 120) {
      countdownColor = "text-amber-400 border-amber-500/30 bg-amber-500/5";
      countdownText = "text-amber-400";
    }
  }

  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-4 py-16 relative z-10">
      {/* Return link */}
      <button
        onClick={() => router.push("/")}
        className="flex items-center gap-2 text-slate-400 hover:text-cyan-300 transition-colors text-sm mb-8 font-medium group backdrop-blur-sm px-3 py-1.5 rounded-lg border border-transparent hover:border-cyan-500/20 hover:bg-cyan-500/5"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Return to Network
      </button>

      {/* Main glass card */}
      <div className="relative rounded-3xl bg-slate-900/40 backdrop-blur-2xl border border-white/10 p-6 sm:p-10 shadow-[0_8px_32px_rgba(0,0,0,0.5)] overflow-hidden">
        {/* Accent light glow */}
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-violet-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />
        
        {/* SUCCESS STATE OVERLAY */}
        {successPayload && isConfirmed && (
          <div className="text-center py-8 animate-in fade-in zoom-in-95 duration-500 relative z-10">
            <CheckCircle className="w-16 h-16 text-cyan-400 mx-auto mb-6 drop-shadow-[0_0_20px_rgba(34,211,238,0.4)]" />
            <h2 className="text-3xl font-extrabold text-white mb-2 tracking-tight">Transmission Confirmed</h2>
            <p className="text-cyan-300/90 font-mono text-sm mb-8 flex items-center justify-center gap-2">
              <Zap className="w-4 h-4" /> {successPayload.message}
            </p>

            <div className="bg-black/40 backdrop-blur-md border border-cyan-500/20 rounded-2xl p-6 text-left max-w-md mx-auto mb-8 shadow-inner relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent pointer-events-none" />
              <h4 className="font-bold text-slate-200 text-xs uppercase font-mono mb-4 border-b border-cyan-500/20 pb-3 flex items-center gap-2">
                <Hexagon className="w-4 h-4 text-cyan-400" /> Allocation Data
              </h4>
              <div className="space-y-3 text-sm relative z-10">
                <div className="flex justify-between items-center"><span className="text-slate-400 text-xs">SKU</span> <span className="font-mono font-medium text-cyan-200">{reservation.sku}</span></div>
                <div className="flex justify-between items-center"><span className="text-slate-400 text-xs">Item</span> <span className="font-medium text-slate-100">{reservation.productName}</span></div>
                <div className="flex justify-between items-center"><span className="text-slate-400 text-xs">Node</span> <span className="font-medium text-slate-100">{reservation.warehouseName}</span></div>
                <div className="flex justify-between items-center"><span className="text-slate-400 text-xs">Volume</span> <span className="font-mono font-bold text-cyan-400">{reservation.quantity} Unit(s)</span></div>
              </div>
            </div>

            <button
              onClick={() => router.push("/")}
              className="px-8 py-3.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/50 hover:border-cyan-400 text-cyan-100 font-bold text-sm tracking-wide shadow-[0_0_15px_rgba(34,211,238,0.2)] active:scale-[0.98] transition-all"
            >
              Initialize New Uplink
            </button>
          </div>
        )}

        {/* ERROR MESSAGE DISPLAY */}
        {errorMsg && !successPayload && (
          <div className="mb-8 p-4 rounded-2xl bg-fuchsia-500/10 border border-fuchsia-500/30 flex gap-3 text-fuchsia-300 text-sm animate-in shake backdrop-blur-md">
            <AlertOctagon className="w-5 h-5 flex-shrink-0" />
            <div className="flex-grow">
              <span className="font-bold text-fuchsia-100">Sync Failure:</span> {errorMsg}
            </div>
          </div>
        )}

        {/* DEFAULT PENDING / CANCELLED / EXPIRED STATE */}
        {!successPayload && (
          <div className="space-y-8 relative z-10">
            {/* Status Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 border-b border-white/10 pb-6">
              <div>
                <span className="inline-block font-mono text-[10px] font-bold text-violet-400 border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 rounded uppercase tracking-widest mb-3 shadow-[0_0_10px_rgba(139,92,246,0.1)]">
                  Active Session
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Quantum Lock Details
                </h2>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {isPending && (
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-bold uppercase tracking-wider shadow-[0_0_10px_rgba(34,211,238,0.15)]">
                    <Clock className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: "3s" }} />
                    Lock Engaged
                  </span>
                )}
                {isConfirmed && (
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider shadow-[0_0_10px_rgba(52,211,153,0.15)]">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
                {isExpired && (
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-400 text-xs font-bold uppercase tracking-wider shadow-[0_0_10px_rgba(217,70,239,0.15)]">
                    <XCircle className="w-3.5 h-3.5" />
                    Lock Decayed
                  </span>
                )}
                {isCancelled && (
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <Trash2 className="w-3.5 h-3.5" />
                    Discarded
                  </span>
                )}
              </div>
            </div>

            {/* Expiring Countdown */}
            {isPending && timeLeft !== null && (
              <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 transition-all duration-300 backdrop-blur-md ${countdownColor}`}>
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl bg-white/5 border border-white/10 ${countdownText}`}>
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`font-extrabold text-sm ${countdownText}`}>Temporal Holding Window</h3>
                    <p className="text-xs text-slate-400 mt-1 font-mono">Finalize transmission before decay sequence.</p>
                  </div>
                </div>

                <div className="bg-black/40 px-4 py-2 rounded-xl border border-white/5 shadow-inner">
                  <span className={`font-mono text-3xl font-black tracking-widest tabular-nums drop-shadow-[0_0_8px_currentColor] ${countdownText}`}>
                    {formatTime(timeLeft)}
                  </span>
                </div>
              </div>
            )}

            {/* Expired Notification panel */}
            {isExpired && (
              <div className="p-6 rounded-2xl bg-fuchsia-500/10 border border-fuchsia-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left backdrop-blur-md">
                <div className="flex items-center gap-4 text-left">
                  <AlertOctagon className="w-10 h-10 text-fuchsia-500 flex-shrink-0 drop-shadow-[0_0_10px_rgba(217,70,239,0.4)]" />
                  <div>
                    <h3 className="font-extrabold text-sm text-fuchsia-200">Temporal Lock Decayed (410)</h3>
                    <p className="text-xs text-fuchsia-300/80 mt-1">
                      The allocation has been returned to the global pool.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => router.push("/")}
                  className="px-5 py-2.5 rounded-xl bg-fuchsia-500/20 border border-fuchsia-500/30 hover:bg-fuchsia-500/30 hover:border-fuchsia-400 transition-all text-xs font-bold text-fuchsia-100 whitespace-nowrap"
                >
                  Return to Network
                </button>
              </div>
            )}

            {/* Order specs details */}
            <div className="bg-black/30 backdrop-blur-md rounded-2xl border border-white/10 p-6 shadow-inner">
              <h4 className="flex items-center gap-2 text-xs font-bold text-violet-300 font-mono tracking-wider uppercase mb-5 border-b border-white/10 pb-3">
                <Sparkles className="w-4 h-4 text-violet-400" />
                Secured Asset Details
              </h4>

              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-white/5 pb-4">
                  <span className="text-xs text-slate-400 uppercase tracking-wide">Designation</span>
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-bold text-slate-100">{reservation.productName}</div>
                    <div className="text-[10px] text-cyan-400 font-mono font-semibold uppercase mt-0.5">{reservation.sku}</div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-white/5 pb-4">
                  <span className="text-xs text-slate-400 uppercase tracking-wide">Storage Node</span>
                  <span className="text-sm font-semibold text-slate-200">{reservation.warehouseName}</span>
                </div>

                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-white/5 pb-4">
                  <span className="text-xs text-slate-400 uppercase tracking-wide">Volume</span>
                  <span className="text-sm font-bold text-violet-400 font-mono bg-violet-500/10 px-2 py-0.5 rounded border border-violet-500/20">{reservation.quantity} Unit(s)</span>
                </div>

                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                  <span className="text-xs text-slate-400 uppercase tracking-wide">Reference Hash</span>
                  <span className="text-[10px] font-mono text-slate-500 bg-black/50 px-2 py-1 rounded">{reservation.id}</span>
                </div>
              </div>
            </div>

            {/* Actions panel */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-white/10">
              {isPending && (
                <>
                  {/* Cancel Button */}
                  <button
                    onClick={() => releaseMutation.mutate()}
                    disabled={releaseMutation.isPending || confirmMutation.isPending}
                    className="w-full sm:w-1/3 flex items-center justify-center gap-2 px-6 py-4 rounded-xl text-sm font-bold border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 transition-all disabled:opacity-50 text-slate-300"
                  >
                    {releaseMutation.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        Abort
                      </>
                    )}
                  </button>

                  {/* Confirm Button */}
                  <button
                    onClick={() => confirmMutation.mutate()}
                    disabled={confirmMutation.isPending || releaseMutation.isPending}
                    className="w-full sm:flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl text-sm font-bold bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.3)] disabled:opacity-50 active:scale-[0.98] transition-all relative overflow-hidden group"
                  >
                    <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-[shimmer_1.5s_infinite]" />
                    {confirmMutation.isPending ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin relative z-10" />
                        <span className="relative z-10">Authenticating...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 relative z-10" />
                        <span className="relative z-10">Execute Transmission</span>
                      </>
                    )}
                  </button>
                </>
              )}

              {!isPending && (
                <button
                  onClick={() => router.push("/")}
                  className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl text-sm font-bold bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-slate-200 transition-all"
                >
                  <ArrowLeft className="w-4 h-4" /> Return to Network
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

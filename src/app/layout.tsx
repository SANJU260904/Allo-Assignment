import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Allo Hub | Quantum Fulfillment Network",
  description: "Cyber-grade distributed inventory allocation engine. Multi-node warehouse reservation system with real-time concurrency locking and race-condition protection.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-50 font-sans selection:bg-violet-500/30 selection:text-white relative overflow-x-hidden">
        {/* Animated background orbs */}
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-violet-600/10 blur-[120px] pointer-events-none animate-pulse-glow" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-cyan-600/10 blur-[120px] pointer-events-none animate-pulse-glow" style={{ animationDelay: "1.5s" }} />
        
        <div className="relative z-10 flex-1 flex flex-col">
          {/* Top Navigation Bar */}
          <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-slate-950/60 backdrop-blur-xl">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center shadow-[0_0_10px_rgba(139,92,246,0.5)]">
                    <span className="text-white font-black text-xs">A</span>
                  </div>
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 blur opacity-50" />
                </div>
                <span className="font-extrabold tracking-tight text-sm bg-clip-text text-transparent bg-gradient-to-r from-violet-300 to-cyan-300">Allo Hub</span>
                <span className="hidden sm:inline text-[10px] font-mono text-slate-500 border border-white/10 px-1.5 py-0.5 rounded bg-white/5">QUANTUM NETWORK</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE
                </div>
                <div className="hidden sm:block text-[10px] font-mono text-slate-500">
                  REDIS + POSTGRES
                </div>
              </div>
            </div>
          </nav>
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}



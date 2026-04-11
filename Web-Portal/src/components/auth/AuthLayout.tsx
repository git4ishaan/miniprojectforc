import { ReactNode } from "react";
import { Grid } from "lucide-react";
import Image from "next/image";

export default function AuthLayout({ children, title, subtitle }: { children: ReactNode, title: string, subtitle: string }) {
    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#0E0F11] relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[var(--coral)] opacity-[0.05] blur-[120px]" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[var(--teal)] opacity-[0.05] blur-[120px]" />
                {/* Grid Pattern */}
                <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.02]" />
            </div>

            <div className="w-full max-w-[1200px] h-[700px] grid grid-cols-1 lg:grid-cols-2 gap-0 overflow-hidden rounded-3xl border border-white/5 bg-[#161719]/50 backdrop-blur-xl shadow-2xl relative z-10 mx-4">

                {/* Left Side - Visuals */}
                <div className="hidden lg:flex flex-col justify-between p-12 relative bg-gradient-to-br from-[#161719] to-black border-r border-white/5">
                    <div className="z-10">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--coral)] to-[var(--coral-light)] flex items-center justify-center text-black font-bold text-xl shadow-[0_0_20px_rgba(224,90,71,0.3)] mb-8">
                            <Image src="/favicon.svg" alt="CDCS" width={48} height={48} className="rounded-md w-full h-full object-contain" unoptimized />
                        </div>
                        <h1 className="text-4xl font-[family-name:var(--font-heading)] font-bold text-white mb-4 leading-tight">
                            Campus Distributed <br /> Computing System
                        </h1>
                        <p className="text-[var(--text-secondary)] text-lg max-w-sm">
                            Harnessing the idle power of university labs for scientific breakthroughs.
                        </p>
                    </div>

                    {/* Stats / Visual Element */}
                    <div className="bg-white/5 rounded-2xl p-6 border border-white/5 backdrop-blur-sm">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-10 h-10 rounded-full bg-[var(--teal)]/20 flex items-center justify-center text-[var(--teal)]">
                                <Grid size={20} />
                            </div>
                            <div>
                                <div className="text-white font-bold">Network Status</div>
                                <div className="text-xs text-[var(--teal)]">Operational</div>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full w-[75%] bg-[var(--teal)]/50 rounded-full" />
                            </div>
                            <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                                <span>Load</span>
                                <span>75%</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Side - Form */}
                <div className="flex flex-col items-center justify-center p-8 lg:p-12 bg-transparent">
                    <div className="w-full space-y-8 flex flex-col items-center justify-center">
                        <div className="text-center">
                            <h2 className="text-2xl font-bold text-white tracking-tight">{title}</h2>
                            <p className="text-[var(--text-secondary)] mt-2">{subtitle}</p>
                        </div>

                        {children}
                    </div>
                </div>
            </div>
        </div>
    )
}

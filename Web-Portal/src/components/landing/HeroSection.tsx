"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Terminal, Cpu, LineChart } from "lucide-react";

export default function HeroSection() {
    return (
        <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden">
            {/* Animated Grid Background */}
            <div className="absolute inset-0 z-0 opacity-20">
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_50%,#000_70%,transparent_100%)]"></div>
            </div>

            {/* Glowing Orbs */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[var(--purple)]/20 rounded-full blur-[128px] pointer-events-none animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[var(--coral)]/20 rounded-full blur-[128px] pointer-events-none animate-pulse delay-1000"></div>

            <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                >
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-[var(--coral)] mb-8">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--coral)] opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--coral)]"></span>
                        </span>
                        System Online
                    </div>

                    <h1 className="text-6xl md:text-8xl font-bold font-[family-name:var(--font-heading)] mb-6 tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60">
                        Compute Without <br />
                        <span className="text-[var(--coral)]">Constraints.</span>
                    </h1>

                    <p className="mt-8 text-xl text-[var(--text-secondary)] max-w-2xl mx-auto font-[family-name:var(--font-body)] leading-relaxed">
                        Access high-performance computing resources instantly.
                        Submit Python scripts, ML models, and data analysis tasks to our distributed campus grid.
                    </p>

                    <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <Link
                            href="/dashboard/submit"
                            className="group bg-[var(--coral)] text-black px-8 py-4 rounded-full font-bold text-lg flex items-center gap-2 hover:bg-[#E87060] transition-all hover:scale-105 shadow-[0_0_20px_rgba(224,90,71,0.3)]"
                        >
                            Start Computing <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <Link
                            href="#docs"
                            className="px-8 py-4 rounded-full font-medium text-white border border-white/10 hover:bg-white/5 transition-colors flex items-center gap-2"
                        >
                            <Terminal size={18} />
                            Read Documentation
                        </Link>
                    </div>
                </motion.div>

                {/* Floating Elements */}
                <div className="absolute top-1/2 -left-35 hidden lg:block">
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5, duration: 1 }}
                        className="animate-float"
                    >
                        <div className="glass-card p-4 rounded-2xl border border-white/10 bg-black/40 backdrop-blur-md flex items-center gap-4 shadow-[0_0_30px_rgba(107,92,231,0.2)]">
                            <div className="p-3 rounded-xl bg-[var(--purple)]/20 text-[var(--purple)]">
                                <Cpu size={32} />
                            </div>
                            <div className="text-left">
                                <div className="text-xs text-[var(--text-secondary)] font-mono uppercase">Node Status</div>
                                <div className="text-sm font-bold flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                    Optimized
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>

                <div className="absolute bottom-1/3 -right-30 hidden lg:block">
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.7, duration: 1 }}
                        className="animate-float-delayed"
                    >
                        <div className="glass-card p-4 rounded-2xl border border-white/10 bg-black/40 backdrop-blur-md flex items-center gap-4 shadow-[0_0_30px_rgba(184,221,232,0.2)]">
                            <div className="p-3 rounded-xl bg-[var(--teal)]/20 text-[var(--teal)]">
                                <LineChart size={32} />
                            </div>
                            <div className="text-left">
                                <div className="text-xs text-[var(--text-secondary)] font-mono uppercase">Throughput</div>
                                <div className="text-sm font-bold">1.2 PFlops</div>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Code Snippet Decoration */}
                <div className="absolute bottom-10 left-0 hidden lg:block opacity-40 mix-blend-screen pointer-events-none">
                    <pre className="text-[10px] text-[var(--text-muted)] font-mono text-left bg-black/20 p-4 rounded-lg border border-white/5">
                        <code>
                            {`> init_cluster()
> locating_nodes... [OK]
> allocating_gpu... [OK]
> starting_job...`}
                        </code>
                    </pre>
                </div>
            </div>
        </section>
    );
}

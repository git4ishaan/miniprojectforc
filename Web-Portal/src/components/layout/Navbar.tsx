"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export default function Navbar() {
    const { isSignedIn } = useUser();

    return (
        <nav className="fixed top-0 left-0 w-full z-50 border-b border-white/5 bg-[var(--bg-base)]/80 backdrop-blur-md">
            <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                {/* Logo */}
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg overflow-hidden">
                        <Image src="/favicon.svg" alt="CDCS" width={32} height={32} unoptimized />
                    </div>
                    <span className="font-[family-name:var(--font-heading)] font-bold md:text-lg text-sm tracking-tight">
                        Campus Compute
                    </span>
                </div>

                {/* Desktop Links */}
                <div className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--text-secondary)]">
                    <Link href="#features" className="hover:text-white transition-colors">Features</Link>
                    <Link href="#stats" className="hover:text-white transition-colors">Live Stats</Link>
                    <Link href="#docs" className="hover:text-white transition-colors">Documentation</Link>
                </div>

                {/* CTA */}
                <div>
                    {isSignedIn ? (
                        <Link
                            href="/dashboard"
                            className="bg-[var(--coral)] text-black px-4 py-2 rounded-lg font-bold md:text-sm text-xs hover:bg-[#E87060] transition-colors flex items-center gap-2"
                        >
                            Go to Dashboard <ArrowRight size={16} />
                        </Link>
                    ) : (
                        <Link
                            href="/sign-in"
                            className="bg-white/10 border border-white/10 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-white/20 transition-colors"
                        >
                            Student Login
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
}

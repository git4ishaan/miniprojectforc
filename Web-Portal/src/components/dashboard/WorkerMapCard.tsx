"use client";

import { Card } from "@/components/ui/Card";
import { ArrowUpRight, ChevronDown, MapPin } from "lucide-react";

export default function WorkerMapCard() {
    return (
        <Card className="bg-[var(--teal)] text-[var(--teal-dark)] border-none relative overflow-hidden h-full min-h-[300px]">
            {/* Map Background Placeholder */}
            <div className="absolute inset-0 opacity-40 mix-blend-multiply"
                style={{
                    backgroundImage: 'url("https://api.mapbox.com/styles/v1/mapbox/light-v10/static/-73.935242,40.730610,12,0/800x600?access_token=pk.eyJ1IjoiZGVtbyIsImEiOiJja2VzbHM2c3MwY2F3MnZwZGFhZ2p2em1wIn0.A_A_A")', // Placeholder URL, in real app usage static image or map library
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    filter: 'grayscale(100%) sepia(20%) hue-rotate(150deg)'
                }}
            >
                {/* If image fails or for offline dev, use a grid pattern */}
                <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-50"></div>
            </div>

            <div className="p-6 relative z-10 flex flex-col h-full">
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                    <h2 className="text-xl font-[family-name:var(--font-heading)] font-bold uppercase tracking-wide">Points</h2>

                    <div className="flex gap-2">
                        <button className="px-3 py-1 rounded-full bg-black/5 text-xs font-medium flex items-center gap-1 hover:bg-black/10 transition-colors backdrop-blur-sm">
                            all points <ChevronDown size={12} />
                        </button>
                        <button className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center hover:bg-black/10 transition-colors backdrop-blur-sm">
                            <ArrowUpRight size={16} />
                        </button>
                    </div>
                </div>

                {/* Filter */}
                <div className="mb-auto">
                    <button className="px-3 py-1 rounded-full bg-black/5 text-xs font-medium flex items-center gap-1 hover:bg-black/10 transition-colors backdrop-blur-sm">
                        profitability rate <ChevronDown size={12} />
                    </button>
                </div>

                {/* Location Pin Card (Floating) */}
                <div className="mt-8 self-end md:self-center w-full max-w-[200px]">
                    <div className="relative">
                        {/* Pin Dot on Map */}
                        <div className="absolute -top-12 -left-8 w-4 h-4 bg-black rounded-full border-2 border-[var(--teal)] shadow-lg animate-pulse" />
                        <div className="absolute -top-16 -right-12 w-4 h-4 bg-[var(--coral)] rounded-full border-2 border-white shadow-lg" />

                        {/* Popup Card */}
                        <div className="bg-[#1D1E20] text-white p-3 rounded-2xl shadow-xl backdrop-blur-md border border-white/10">
                            <div className="absolute -top-2 right-2 bg-black text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full z-20">
                                +1.1%
                            </div>
                            <h4 className="text-xs font-medium text-gray-400 mb-0.5">Lab Building A</h4>
                            <div className="font-bold text-sm">The Daily Grind</div>
                            <div className="text-[10px] text-gray-500">Astoria, NY</div>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}

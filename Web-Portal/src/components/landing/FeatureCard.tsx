"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";

interface FeatureCardProps {
    icon: ReactNode;
    title: string;
    description: string;
    delay?: number;
}

export default function FeatureCard({ icon, title, description, delay = 0 }: FeatureCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: delay * 0.1 }}
            viewport={{ once: true }}
            className="group p-6 rounded-2xl border border-white/5 bg-white/5 backdrop-blur-sm hover:bg-white/10 hover:border-[var(--coral)]/30 transition-all duration-300"
        >
            <div className="w-12 h-12 rounded-xl bg-[var(--coral)]/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 text-[var(--coral)]">
                {icon}
            </div>
            <h3 className="font-[family-name:var(--font-heading)] font-bold text-xl text-white mb-3">
                {title}
            </h3>
            <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
                {description}
            </p>
        </motion.div>
    );
}

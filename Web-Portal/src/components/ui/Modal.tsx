"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Card } from "./Card";
import { cn } from "@/lib/utils";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
    className?: string;
}

export function Modal({ isOpen, onClose, title, children, className }: ModalProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => {
            document.body.style.overflow = "unset";
        };
    }, [isOpen]);

    if (!mounted) return null;

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div
                className="fixed inset-0"
                onClick={onClose}
                aria-hidden="true"
            />
            <Card className={cn(
                "relative z-50 w-full max-w-lg bg-[var(--bg-card)] border-[var(--border)] shadow-2xl animate-in zoom-in-95 duration-200",
                className
            )}>
                <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
                    {title && (
                        <h3 className="text-lg font-bold font-[family-name:var(--font-heading)] text-white">
                            {title}
                        </h3>
                    )}
                    <button
                        onClick={onClose}
                        className="text-[var(--text-secondary)] hover:text-white transition-colors p-1 rounded-full hover:bg-white/5"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6">
                    {children}
                </div>
            </Card>
        </div>,
        document.body
    );
}

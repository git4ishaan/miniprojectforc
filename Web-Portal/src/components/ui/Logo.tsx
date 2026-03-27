import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

export type LogoVariant = "default" | "light" | "compact" | "icon" | "sidebar";

export type LogoProps = Omit<SVGProps<SVGSVGElement>, "width" | "height" | "viewBox"> & {
    variant?: LogoVariant;
    width?: number | string;
    height?: number | string;
};

const VARIANT_DIMS: Record<LogoVariant, { width: number; height: number; viewBox: string }> = {
    default: { width: 280, height: 56, viewBox: "0 0 280 56" },
    light: { width: 280, height: 56, viewBox: "0 0 280 56" },
    compact: { width: 130, height: 42, viewBox: "0 0 130 42" },
    icon: { width: 48, height: 48, viewBox: "0 0 48 48" },
    sidebar: { width: 120, height: 36, viewBox: "0 0 120 36" },
};

/** Primary — dark (from `public/computelink_cdcs_logo.html`) */
function SvgPrimaryDark(props: SVGProps<SVGSVGElement>) {
    return (
        <svg fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ComputeLink CDCS" {...props}>
            <title>ComputeLink CDCS</title>
            <g>
                <circle cx="14" cy="28" r="5.5" fill="#E8614A" />
                <circle cx="34" cy="14" r="4" fill="#E8614A" opacity={0.75} />
                <circle cx="34" cy="42" r="4" fill="#E8614A" opacity={0.75} />
                <circle cx="54" cy="28" r="3" fill="#E8614A" opacity={0.5} />
                <line x1="14" y1="28" x2="34" y2="14" stroke="#E8614A" strokeWidth={1.5} opacity={0.5} />
                <line x1="14" y1="28" x2="34" y2="42" stroke="#E8614A" strokeWidth={1.5} opacity={0.5} />
                <line x1="34" y1="14" x2="34" y2="42" stroke="#E8614A" strokeWidth={1} opacity={0.3} />
                <line x1="34" y1="14" x2="54" y2="28" stroke="#E8614A" strokeWidth={1} opacity={0.3} />
                <line x1="34" y1="42" x2="54" y2="28" stroke="#E8614A" strokeWidth={1} opacity={0.3} />
                <line x1="14" y1="28" x2="54" y2="28" stroke="#E8614A" strokeWidth={1} opacity={0.18} strokeDasharray="2 2" />
            </g>
            <text
                x="72"
                y="33"
                fontFamily="'SF Pro Display', 'Segoe UI', system-ui, sans-serif"
                fontSize="22"
                fontWeight="700"
                fill="#FFFFFF"
                letterSpacing="-0.5"
            >
                Compute<tspan fill="#E8614A">Link</tspan>
            </text>
            <text
                x="73"
                y="47"
                fontFamily="'SF Mono', 'Fira Code', ui-monospace, monospace"
                fontSize="10"
                fontWeight="400"
                fill="#6B7280"
                letterSpacing="3"
            >
                CDCS PLATFORM
            </text>
        </svg>
    );
}

/** Primary — light */
function SvgPrimaryLight(props: SVGProps<SVGSVGElement>) {
    return (
        <svg fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ComputeLink CDCS" {...props}>
            <title>ComputeLink CDCS</title>
            <g>
                <circle cx="14" cy="28" r="5.5" fill="#E8614A" />
                <circle cx="34" cy="14" r="4" fill="#E8614A" opacity={0.8} />
                <circle cx="34" cy="42" r="4" fill="#E8614A" opacity={0.8} />
                <circle cx="54" cy="28" r="3" fill="#E8614A" opacity={0.55} />
                <line x1="14" y1="28" x2="34" y2="14" stroke="#E8614A" strokeWidth={1.5} opacity={0.55} />
                <line x1="14" y1="28" x2="34" y2="42" stroke="#E8614A" strokeWidth={1.5} opacity={0.55} />
                <line x1="34" y1="14" x2="34" y2="42" stroke="#E8614A" strokeWidth={1} opacity={0.3} />
                <line x1="34" y1="14" x2="54" y2="28" stroke="#E8614A" strokeWidth={1} opacity={0.3} />
                <line x1="34" y1="42" x2="54" y2="28" stroke="#E8614A" strokeWidth={1} opacity={0.3} />
                <line x1="14" y1="28" x2="54" y2="28" stroke="#E8614A" strokeWidth={1} opacity={0.18} strokeDasharray="2 2" />
            </g>
            <text
                x="72"
                y="33"
                fontFamily="'SF Pro Display', 'Segoe UI', system-ui, sans-serif"
                fontSize="22"
                fontWeight="700"
                fill="#1a1a1f"
                letterSpacing="-0.5"
            >
                Compute<tspan fill="#E8614A">Link</tspan>
            </text>
            <text
                x="73"
                y="47"
                fontFamily="'SF Mono', 'Fira Code', ui-monospace, monospace"
                fontSize="10"
                fontWeight="400"
                fill="#9CA3AF"
                letterSpacing="3"
            >
                CDCS PLATFORM
            </text>
        </svg>
    );
}

/** Compact marks — mark + CL·CDCS */
function SvgCompact(props: SVGProps<SVGSVGElement>) {
    return (
        <svg fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="CL CDCS" {...props}>
            <title>ComputeLink CDCS</title>
            <circle cx="10" cy="21" r="5" fill="#E8614A" />
            <circle cx="26" cy="10" r="3.5" fill="#E8614A" opacity={0.7} />
            <circle cx="26" cy="32" r="3.5" fill="#E8614A" opacity={0.7} />
            <circle cx="42" cy="21" r="2.5" fill="#E8614A" opacity={0.45} />
            <line x1="10" y1="21" x2="26" y2="10" stroke="#E8614A" strokeWidth={1.2} opacity={0.5} />
            <line x1="10" y1="21" x2="26" y2="32" stroke="#E8614A" strokeWidth={1.2} opacity={0.5} />
            <line x1="26" y1="10" x2="42" y2="21" stroke="#E8614A" strokeWidth={0.8} opacity={0.3} />
            <line x1="26" y1="32" x2="42" y2="21" stroke="#E8614A" strokeWidth={0.8} opacity={0.3} />
            <line x1="26" y1="10" x2="26" y2="32" stroke="#E8614A" strokeWidth={0.8} opacity={0.25} />
            <text
                x="54"
                y="26"
                fontFamily="'SF Pro Display', 'Segoe UI', system-ui, sans-serif"
                fontSize="18"
                fontWeight="700"
                fill="#FFFFFF"
                letterSpacing="-0.3"
            >
                CL<tspan fill="#E8614A">·</tspan>CDCS
            </text>
        </svg>
    );
}

/** Compact marks — square icon */
function SvgIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="CDCS" {...props}>
            <title>CDCS</title>
            <rect width="48" height="48" rx="12" fill="#1E2128" />
            <circle cx="14" cy="24" r="5" fill="#E8614A" />
            <circle cx="28" cy="13" r="3.5" fill="#E8614A" opacity={0.72} />
            <circle cx="28" cy="35" r="3.5" fill="#E8614A" opacity={0.72} />
            <circle cx="38" cy="24" r="2.5" fill="#E8614A" opacity={0.45} />
            <line x1="14" y1="24" x2="28" y2="13" stroke="#E8614A" strokeWidth={1.2} opacity={0.55} />
            <line x1="14" y1="24" x2="28" y2="35" stroke="#E8614A" strokeWidth={1.2} opacity={0.55} />
            <line x1="28" y1="13" x2="38" y2="24" stroke="#E8614A" strokeWidth={0.9} opacity={0.35} />
            <line x1="28" y1="35" x2="38" y2="24" stroke="#E8614A" strokeWidth={0.9} opacity={0.35} />
            <line x1="28" y1="13" x2="28" y2="35" stroke="#E8614A" strokeWidth={0.8} opacity={0.22} />
        </svg>
    );
}

/** Sidebar size */
function SvgSidebar(props: SVGProps<SVGSVGElement>) {
    return (
        <svg fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ComputeLink" {...props}>
            <title>ComputeLink</title>
            <circle cx="8" cy="18" r="4.5" fill="#E8614A" />
            <circle cx="22" cy="9" r="3" fill="#E8614A" opacity={0.72} />
            <circle cx="22" cy="27" r="3" fill="#E8614A" opacity={0.72} />
            <circle cx="35" cy="18" r="2" fill="#E8614A" opacity={0.45} />
            <line x1="8" y1="18" x2="22" y2="9" stroke="#E8614A" strokeWidth={1} opacity={0.5} />
            <line x1="8" y1="18" x2="22" y2="27" stroke="#E8614A" strokeWidth={1} opacity={0.5} />
            <line x1="22" y1="9" x2="35" y2="18" stroke="#E8614A" strokeWidth={0.8} opacity={0.3} />
            <line x1="22" y1="27" x2="35" y2="18" stroke="#E8614A" strokeWidth={0.8} opacity={0.3} />
            <text
                x="44"
                y="23"
                fontFamily="'SF Pro Display', 'Segoe UI', system-ui, sans-serif"
                fontSize="16"
                fontWeight="700"
                fill="#FFFFFF"
                letterSpacing="-0.3"
            >
                Compute<tspan fill="#E8614A">Link</tspan>
            </text>
        </svg>
    );
}

export function Logo({
    variant = "default",
    className,
    width: widthProp,
    height: heightProp,
    ...rest
}: LogoProps) {
    const spec = VARIANT_DIMS[variant];
    const width = widthProp ?? spec.width;
    const height = heightProp ?? spec.height;
    const viewBox = spec.viewBox;

    const common: SVGProps<SVGSVGElement> = {
        className: cn("shrink-0 select-none", className),
        width,
        height,
        viewBox,
        ...rest,
    };

    switch (variant) {
        case "light":
            return <SvgPrimaryLight {...common} />;
        case "compact":
            return <SvgCompact {...common} />;
        case "icon":
            return <SvgIcon {...common} />;
        case "sidebar":
            return <SvgSidebar {...common} />;
        case "default":
        default:
            return <SvgPrimaryDark {...common} />;
    }
}

export default Logo;

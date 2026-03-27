export type BreadcrumbItem = {
    label: string;
    isLast: boolean;
};

const SEGMENT_LABELS: Record<string, string> = {
    dashboard: "Dashboard",
    admin: "Admin",
    coordinator: "Coordinator",
    submit: "Submit",
    tasks: "Tasks",
    workers: "Workers",
    analytics: "Analytics",
    settings: "Settings",
    users: "Users",
    results: "Results",
    signin: "Sign in",
    signup: "Sign up",
};

function formatSegment(segment: string): string {
    if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
    if (/^[a-f0-9-]{8,}$/i.test(segment) || segment.length > 24) return "Details";
    return segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length === 0) {
        return [{ label: "Home", isLast: true }];
    }

    return segments.map((segment, index) => ({
        label: formatSegment(segment),
        isLast: index === segments.length - 1,
    }));
}

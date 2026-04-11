"use client";

interface Breadcrumb {
    label: string;
    isLast: boolean;
}

export function getBreadcrumbs(pathname: string): Breadcrumb[] {
    if (!pathname) return [];

    const segments = pathname.split("/").filter(Boolean);
    const breadcrumbs: Breadcrumb[] = segments.map((segment, index) => {
        // Format the label: capitalize first letter, replace hyphens with spaces
        const label = segment
            .charAt(0)
            .toUpperCase() + segment.slice(1).replace(/-/g, " ");

        return {
            label,
            isLast: index === segments.length - 1,
        };
    });

    return breadcrumbs;
}

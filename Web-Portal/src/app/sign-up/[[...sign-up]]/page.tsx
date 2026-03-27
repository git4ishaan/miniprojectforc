import { SignUp } from "@clerk/nextjs";
import AuthLayout from "@/components/auth/AuthLayout";

export default function SignUpPage() {
    return (
        <AuthLayout
            title="Create Account"
            subtitle="Join the distributed computing network and contribute to science."
        >
            <SignUp
                appearance={{
                    elements: {
                        rootBox: "w-full max-w-md mx-auto",
                        card: "bg-[var(--bg-card)] border border-[var(--border)] shadow-none rounded-2xl",
                        headerTitle: "hidden",
                        headerSubtitle: "hidden",
                        socialButtonsBlockButton: "bg-[#0E0F11] border-[var(--border)] text-white hover:bg-white/5",
                        formButtonPrimary: "bg-[var(--coral)] hover:bg-[var(--coral-light)] text-black font-semibold shadow-[0_0_20px_rgba(224,90,71,0.25)]",
                        footerActionLink: "text-[var(--coral)] hover:text-[var(--coral-light)]",
                        formFieldLabel: "text-[var(--text-secondary)]",
                        formFieldInput: "bg-[#0E0F11] border-[var(--border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-xl",
                        identityPreviewText: "text-[var(--text-primary)]",
                        formFieldInfoText: "text-[var(--text-muted)]",
                        footer: "text-[var(--text-secondary)]",
                    },
                }}
            />
        </AuthLayout>
    );
}

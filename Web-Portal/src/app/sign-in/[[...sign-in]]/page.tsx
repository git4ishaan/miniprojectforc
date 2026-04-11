import { SignIn } from "@clerk/nextjs";
import AuthLayout from "@/components/auth/AuthLayout";

export default function SignInPage() {
    return (
        <AuthLayout
            title="Welcome Back"
            subtitle="Sign in to access your distributed computing dashboard and manage tasks."
        >
            <SignIn
                appearance={{
                    elements: {
                        rootBox: "bg-black",
                        formButtonPrimary: "bg-[var(--coral)] hover:bg-[var(--coral-light)] text-black",
                        footerActionLink: "text-[var(--coral)] hover:text-[var(--coral-light)]",
                        card: "bg-black shadow-none",
                        headerTitle: "hidden",
                        headerSubtitle: "hidden",
                        formFieldInput: "bg-[var(--bg-card)] border-[var(--border)] text-white",
                    },
                }}
            />
        </AuthLayout>
    );
}

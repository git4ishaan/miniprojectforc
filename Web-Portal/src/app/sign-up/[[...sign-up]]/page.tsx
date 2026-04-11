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
                        formButtonPrimary: "bg-[var(--coral)] hover:bg-[var(--coral-light)] text-black",
                        footerActionLink: "text-[var(--coral)] hover:text-[var(--coral-light)]",
                        card: "bg-black shadow-none",
                        headerTitle: "hidden",
                        headerSubtitle: "hidden",
                    }
                }}
            />
        </AuthLayout>
    );
}

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/landing/HeroSection";

import FeatureCard from "@/components/landing/FeatureCard";
import { Terminal, Brain, BarChart, Server, Shield, Zap } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-[var(--bg-base)] text-white selection:bg-[var(--coral)] selection:text-black">
      <Navbar />

      <HeroSection />



      {/* Features Section */}
      <section id="features" className="py-24 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold font-[family-name:var(--font-heading)] mb-4">
              Power Your Research
            </h2>
            <p className="text-[var(--text-secondary)] max-w-2xl mx-auto">
              Leverage the full potential of campus infrastructure with our specialized compute modules.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<Terminal size={24} />}
              title="Script Execution"
              description="Run Python, Bash, or C++ scripts directly on high-performance nodes. Perfect for simulations and data processing."
              delay={0}
            />
            <FeatureCard
              icon={<Brain size={24} />}
              title="ML Training"
              description="Train PyTorch and TensorFlow models with GPU acceleration where available. Automated checkpointing included."
              delay={1}
            />
            <FeatureCard
              icon={<BarChart size={24} />}
              title="Data Analysis"
              description="Process large datasets with localized storage access. Optimized for R and Pandas workloads."
              delay={2}
            />
            <FeatureCard
              icon={<Server size={24} />}
              title="Distributed Grid"
              description="Your task is intelligently routed to the most capable idle node in the network for maximum efficiency."
              delay={3}
            />
            <FeatureCard
              icon={<Shield size={24} />}
              title="Secure Sandboxing"
              description="Every task runs in an isolated environment, ensuring security and preventing resource contention."
              delay={4}
            />
            <FeatureCard
              icon={<Zap size={24} />}
              title="Real-time Results"
              description="Stream logs and download output files instantly from the dashboard as soon as your task completes."
              delay={5}
            />
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

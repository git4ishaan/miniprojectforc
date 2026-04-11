export default function Footer() {
    return (
        <footer className="border-t border-white/5 bg-[#0A0A0C] py-12">
            <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                <div className="col-span-1 md:col-span-2">
                    <h3 className="font-[family-name:var(--font-heading)] font-bold text-xl mb-4">Campus Compute</h3>
                    <p className="text-[var(--text-secondary)] text-sm max-w-sm">
                        A distributed computing grid powered by idle lab resources.
                        Democratizing high-performance computing for student research.
                    </p>
                </div>
                <div>
                    <h4 className="font-bold text-white mb-4">Resources</h4>
                    <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                        <li><a href="#" className="hover:text-[var(--coral)]">Documentation</a></li>
                        <li><a href="#" className="hover:text-[var(--coral)]">Python SDK</a></li>
                        <li><a href="#" className="hover:text-[var(--coral)]">API Reference</a></li>
                        <li><a href="#" className="hover:text-[var(--coral)]">Examples</a></li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-bold text-white mb-4">Legal</h4>
                    <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
                        <li><a href="#" className="hover:text-[var(--coral)]">Privacy Policy</a></li>
                        <li><a href="#" className="hover:text-[var(--coral)]">Terms of Usage</a></li>
                        <li><a href="#" className="hover:text-[var(--coral)]">Lab Compliance</a></li>
                    </ul>
                </div>
            </div>
            <div className="max-w-7xl mx-auto px-6 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center text-xs text-[var(--text-muted)]">
                <p>&copy; 2026 Campus Distributed Computing System. All rights reserved.</p>
                <div className="flex gap-4 mt-4 md:mt-0">
                    <span>System Status: <span className="text-green-500">Operational</span></span>
                    <span>v1.0.2</span>
                </div>
            </div>
        </footer>
    );
}

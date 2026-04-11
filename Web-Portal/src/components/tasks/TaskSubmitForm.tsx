"use client";

import { Card } from "@/components/ui/Card";
import { Upload, Cpu, Zap, Clock, Loader2, FileCode, Database, FileJson, Gauge } from "lucide-react";
import { useState, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { Toast, ToastType } from "../ui/Toast";

export default function TaskSubmitForm() {
    const [file, setFile] = useState<File | null>(null);
    const [fileName, setFileName] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [type, setType] = useState("Python Script (.py)");
    const [cpu, setCpu] = useState(2);
    const [memory, setMemory] = useState(4096);
    const [timeout, setTimeoutVal] = useState("1 hour");
    const [isSubmitting, setIsSubmitting] = useState(false);

    // ML Specific Fields
    const [requiresGpu, setRequiresGpu] = useState(false);
    const [datasetFile, setDatasetFile] = useState<File | null>(null);
    const [datasetUrl, setDatasetUrl] = useState("");
    const [requirementsFile, setRequirementsFile] = useState<File | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const datasetInputRef = useRef<HTMLInputElement>(null);
    const reqsInputRef = useRef<HTMLInputElement>(null);

    const { user } = useUser();
    const router = useRouter();

    const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({
        message: "",
        type: "success",
        isVisible: false
    });

    const showToast = (message: string, type: ToastType) => {
        setToast({ message, type, isVisible: true });
    };

    const closeToast = () => {
        setToast(prev => ({ ...prev, isVisible: false }));
    };

    const generateUploadUrl = useMutation(api.files.generateUploadUrl);
    const submitTask = useMutation(api.tasks.submit);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (f: File | null) => void) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setter(selectedFile);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file && !fileName) {
            showToast("Please upload a script file.", "error");
            return;
        }

        setIsSubmitting(true);
        try {
            let mainFileStorageId = "";
            let datasetStorageId = "";
            let requirementsStorageId = "";

            // Helper to upload file
            const uploadFile = async (f: File) => {
                const postUrl = await generateUploadUrl();
                const result = await fetch(postUrl, {
                    method: "POST",
                    headers: { "Content-Type": f.type },
                    body: f,
                });
                if (!result.ok) throw new Error(`Upload failed for ${f.name}`);
                const json = await result.json();
                return json.storageId;
            };

            // 1. Upload Main Script
            if (file) {
                mainFileStorageId = await uploadFile(file);
            } else {
                throw new Error("No script file selected");
            }

            // 2. Upload Dataset (if provided)
            if (datasetFile) {
                datasetStorageId = await uploadFile(datasetFile);
            }

            // 3. Upload Requirements (if provided)
            if (requirementsFile) {
                requirementsStorageId = await uploadFile(requirementsFile);
            }

            // 4. Submit task
            await submitTask({
                name: name || "Untitled Task",
                type,
                taskType: type.includes("ML") ? "ml_training" : "python",
                priority: 1,
                fileStorageId: mainFileStorageId,
                datasetStorageId: datasetStorageId || undefined,
                datasetUrl: datasetUrl || undefined,
                requirementsStorageId: requirementsStorageId || undefined,
                requiresGpu,
                gpuMemoryMb: requiresGpu ? 8192 : 0, // Default 8GB if GPU requested
                cpuCores: cpu,
                memoryMb: memory,
                maxExecutionTime: parseInt(timeout.split(" ")[0]) * 3600,
                userId: user?.id ?? "",
            });

            // Reset form
            setName("");
            setFile(null);
            setFileName(null);
            setDatasetFile(null);
            setRequirementsFile(null);
            setDatasetUrl("");
            setRequiresGpu(false);

            if (fileInputRef.current) fileInputRef.current.value = "";
            if (datasetInputRef.current) datasetInputRef.current.value = "";
            if (reqsInputRef.current) reqsInputRef.current.value = "";

            showToast("Task Submitted Successfully! Redirecting...", "success");

            // Redirect after delay
            window.setTimeout(() => {
                router.push("/dashboard/tasks");
            }, 2000);

        } catch (error) {
            console.error(error);
            showToast("Failed to submit task: " + (error instanceof Error ? error.message : String(error)), "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="max-w-3xl mx-auto bg-[var(--bg-card)] border-[var(--border)] text-white relative">
            <div className="p-8">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-[family-name:var(--font-heading)] font-bold mb-2">Submit Compute Task</h1>
                    <p className="text-[var(--text-secondary)]">Upload your script and configure resource allocation.</p>
                </div>

                <form className="space-y-6" onSubmit={handleSubmit}>
                    {/* Task Name & Type */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-400">Task Name</label>
                            <input
                                type="text"
                                placeholder="e.g. Neural Net Training v4"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-[#0E0F11] border border-[var(--border)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[var(--coral)] transition-colors"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-400">Type</label>
                            <select
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                                className="w-full bg-[#0E0F11] border border-[var(--border)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[var(--coral)] transition-colors appearance-none"
                            >
                                <option>Python Script (.py)</option>
                                <option>Data Analysis (R, Pandas)</option>
                                <option>ML Training (PyTorch/TF)</option>
                                <option>Simulation (C++/Fortran)</option>
                            </select>
                        </div>
                    </div>

                    {/* File Upload */}
                    <div
                        className={`border-2 border-dashed rounded-2xl p-8 transition-colors cursor-pointer text-center group ${fileName ? 'border-[var(--coral)] bg-white/5' : 'border-[var(--border)] hover:border-[var(--coral)] hover:bg-white/5'}`}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors ${fileName ? 'bg-[var(--coral)] text-black' : 'bg-[var(--bg-base)] group-hover:bg-[var(--coral)] group-hover:text-black'}`}>
                            {fileName ? <FileCode size={20} /> : <Upload size={20} />}
                        </div>
                        <h3 className="font-medium mb-1">
                            {fileName ? fileName : "Drop your main script here"}
                        </h3>
                        <p className="text-sm text-gray-500">
                            click to browse (.py, .sh)
                        </p>
                        <input
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            accept=".py,.sh,.r,.js,.ts,.cpp,.c"
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) { setFile(f); setFileName(f.name); }
                            }}
                        />
                    </div>

                    {/* ML Specific Options */}
                    {type === "ML Training (PyTorch/TF)" && (
                        <div className="space-y-4 p-4 rounded-xl bg-white/5 border border-[var(--border)]">
                            <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--blue)] flex items-center gap-2">
                                <Gauge size={16} /> ML Configuration
                            </h3>

                            {/* GPU Toggle */}
                            <div className="flex items-center justify-between bg-[#0E0F11] p-3 rounded-lg border border-[var(--border)]">
                                <span className="flex items-center gap-2 text-sm font-medium">
                                    <Cpu size={16} className={requiresGpu ? "text-[var(--coral)]" : "text-gray-500"} />
                                    Enable GPU Acceleration
                                </span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={requiresGpu} onChange={e => setRequiresGpu(e.target.checked)} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--coral)]"></div>
                                </label>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Dataset */}
                                <div className="space-y-2">
                                    <label className="text-xs font-medium text-gray-400">Dataset (Zip/Tar or URL)</label>
                                    <div className="flex gap-2">
                                        <button type="button" onClick={() => datasetInputRef.current?.click()} className="bg-[#0E0F11] border border-[var(--border)] px-3 py-2 rounded-lg text-sm hover:border-[var(--blue)] transition-colors flex items-center gap-2">
                                            <Database size={14} /> {datasetFile ? "File Selected" : "Upload"}
                                        </button>
                                        <input
                                            type="text"
                                            placeholder="Or enter public URL..."
                                            value={datasetUrl}
                                            onChange={(e) => setDatasetUrl(e.target.value)}
                                            className="flex-1 bg-[#0E0F11] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--blue)]"
                                        />
                                        <input ref={datasetInputRef} type="file" className="hidden" accept=".zip,.tar,.gz,.csv" onChange={(e) => handleFileChange(e, setDatasetFile)} />
                                    </div>
                                    {datasetFile && <div className="text-xs text-[var(--blue)] truncate">Selected: {datasetFile.name}</div>}
                                </div>

                                {/* Requirements */}
                                <div className="space-y-2">
                                    <label className="text-xs font-medium text-gray-400">Requirements.txt</label>
                                    <div className="flex gap-2">
                                        <button type="button" onClick={() => reqsInputRef.current?.click()} className="w-full bg-[#0E0F11] border border-[var(--border)] px-3 py-2 rounded-lg text-sm hover:border-[var(--blue)] transition-colors flex items-center justify-center gap-2">
                                            <FileJson size={14} /> {requirementsFile ? requirementsFile.name : "Upload requirements.txt"}
                                        </button>
                                        <input ref={reqsInputRef} type="file" className="hidden" accept=".txt" onChange={(e) => handleFileChange(e, setRequirementsFile)} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Resources */}
                    <div className="space-y-6 pt-4">
                        <h3 className="text-sm font-bold uppercase tracking-wide text-gray-500">Resource Allocation</h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-[#0E0F11] p-4 rounded-xl border border-[var(--border)]">
                                <div className="flex items-center gap-2 mb-3 text-[var(--coral)]">
                                    <Cpu size={18} />
                                    <span className="text-sm font-bold">CPU Cores</span>
                                </div>
                                <input
                                    type="range"
                                    min="1" max="8" step="1"
                                    value={cpu}
                                    onChange={(e) => setCpu(parseInt(e.target.value))}
                                    className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-[var(--coral)]"
                                />
                                <div className="mt-2 text-right font-mono text-sm">{cpu} Cores</div>
                            </div>

                            <div className="bg-[#0E0F11] p-4 rounded-xl border border-[var(--border)]">
                                <div className="flex items-center gap-2 mb-3 text-[var(--purple)]">
                                    <Zap size={18} />
                                    <span className="text-sm font-bold">Memory</span>
                                </div>
                                <input
                                    type="range"
                                    min="512" max="16384" step="512"
                                    value={memory}
                                    onChange={(e) => setMemory(parseInt(e.target.value))}
                                    className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-[var(--purple)]"
                                />
                                <div className="mt-2 text-right font-mono text-sm">{memory} MB</div>
                            </div>

                            <div className="bg-[#0E0F11] p-4 rounded-xl border border-[var(--border)]">
                                <div className="flex items-center gap-2 mb-3 text-[var(--teal)]">
                                    <Clock size={18} />
                                    <span className="text-sm font-bold">Timeout</span>
                                </div>
                                <select
                                    value={timeout}
                                    onChange={(e) => setTimeoutVal(e.target.value)}
                                    className="w-full bg-transparent border-none text-sm font-mono text-right focus:outline-none"
                                >
                                    <option>10 min</option>
                                    <option>30 min</option>
                                    <option>1 hour</option>
                                    <option>6 hours</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-[var(--coral)] text-black font-bold py-4 rounded-xl hover:bg-[#E87060] transition-transform active:scale-[0.99] shadow-[0_0_20px_rgba(224,90,71,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="animate-spin" size={20} />
                                Submitting...
                            </>
                        ) : (
                            "Submit Task →"
                        )}
                    </button>
                </form>
            </div>

            <Toast
                message={toast.message}
                type={toast.type}
                isVisible={toast.isVisible}
                onClose={closeToast}
            />
        </Card>
    );
}

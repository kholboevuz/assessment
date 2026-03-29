/* eslint-disable react/no-unescaped-entities */
"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import {
    Table, TableBody, TableCell, TableHead,
    TableHeader, TableRow,
} from "@/components/ui/table"
import {
    Dialog, DialogContent, DialogDescription,
    DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import {
    ArrowLeft, Upload, Search, Trash2, RefreshCw,
    FileSpreadsheet, ChevronLeft, ChevronRight,
    Loader2, AlertCircle, CheckCircle2, Download,
    BookOpenCheck, ChevronDown, ChevronUp,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"


// ── Types ─────────────────────────────────────────────────────────────────────

type CaseType = "kompetensiya" | "vaziyat"

interface CaseAnswerOption {
    label: "A" | "B" | "C" | "D" | "E"
    text: string
}

interface CaseScore {
    label: "A" | "B" | "C" | "D" | "E"
    score: number
}

interface CaseSubQuestion {
    question_text: string
    answers: CaseAnswerOption[]
}

interface CaseGroup {
    _id: string
    case_type: CaseType
    keys_text: string
    questions: CaseSubQuestion[]
    answer_scores: CaseScore[]
    order_index: number
    createdAt: string
}

interface Pagination {
    total: number
    page: number
    limit: number
    totalPages: number
}

interface BlankInfo {
    _id: string
    question_name: string
    question_description: string
    question_count: number
}

interface UploadResult {
    message: string
    parsed: { totalRows: number; validCount: number; totalQCount: number }
    errors: string[]
}

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 8

const LABEL_COLORS: Record<string, string> = {
    A: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    B: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    C: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    D: "bg-violet-500/10 text-violet-600 border-violet-500/20",
    E: "bg-rose-500/10 text-rose-600 border-rose-500/20",
}

const CASE_CFG: Record<CaseType, {
    label: string
    color: string
    bg: string
    border: string
    template: string
}> = {
    kompetensiya: {
        label: "Kompetensiyani aniqlash",
        color: "text-blue-600 dark:text-blue-400",
        bg: "bg-blue-500/10",
        border: "border-blue-500/30",
        template: "/keys_kompetensiya_shablon.xlsx",
    },
    vaziyat: {
        label: "Vaziyatli keys",
        color: "text-emerald-600 dark:text-emerald-400",
        bg: "bg-emerald-500/10",
        border: "border-emerald-500/30",
        template: "/keys_kompetensiya_shablon.xlsx",
    },
}

// ── ScoreBadge ────────────────────────────────────────────────────────────────

function ScoreBadge({ score }: { score: number }) {
    return (
        <span className={cn(
            "inline-flex items-center justify-center min-w-[28px] h-6 rounded px-1.5 text-xs font-bold tabular-nums",
            score > 0 ? "bg-emerald-500/10 text-emerald-600"
                : score < 0 ? "bg-red-500/10 text-red-600"
                    : "bg-muted text-muted-foreground"
        )}>
            {score > 0 ? `+${score}` : score}
        </span>
    )
}

// ── Upload Section ────────────────────────────────────────────────────────────

interface UploadSectionProps {
    caseType: CaseType
    blankId: string
    count: number
    onSuccess: () => void
}

function UploadSection({ caseType, blankId, count, onSuccess }: UploadSectionProps) {
    const [open, setOpen] = useState(false)
    const [file, setFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [result, setResult] = useState<UploadResult | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)
    const cfg = CASE_CFG[caseType]

    const reset = () => { setFile(null); setResult(null) }

    const handleFile = (f: File) => {
        const ext = f.name.split(".").pop()?.toLowerCase()
        if (!["xlsx", "xls"].includes(ext ?? "")) {
            toast.error("Faqat .xlsx yoki .xls fayl")
            return
        }
        setFile(f)
        setResult(null)
    }

    const handleUpload = async () => {
        if (!file) return
        setUploading(true)
        try {
            const fd = new FormData()
            fd.append("file", file)
            fd.append("type", caseType)
            const res = await axiosClient.post<UploadResult>(
                `/api/question-blanks/${blankId}/case-questions/upload`,
                fd,
                { headers: { "Content-Type": "multipart/form-data" } }
            )
            setResult(res.data)
            toast.success(res.data.message)
            onSuccess()
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })
                ?.response?.data?.message ?? "Yuklashda xato"
            toast.error(msg)
        } finally {
            setUploading(false)
        }
    }

    return (
        <>
            {/* Card trigger */}
            <div className={cn(
                "rounded-xl border-2 border-dashed p-4 flex items-center justify-between gap-4 transition-colors",
                cfg.border, "hover:bg-muted/20"
            )}>
                <div className="flex items-center gap-3">
                    <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", cfg.bg)}>
                        <BookOpenCheck className={cn("h-5 w-5", cfg.color)} />
                    </div>
                    <div>
                        <p className="font-semibold text-sm">{cfg.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {count > 0
                                ? <span className={cfg.color}>{count} ta keys guruhi yuklangan</span>
                                : "Hali yuklanmagan"
                            }
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <Button
                        variant="outline" size="sm" className="gap-1.5 text-xs"
                        onClick={() => window.open(cfg.template, "_blank")}
                    >
                        <Download className="h-3.5 w-3.5" /> Shablon
                    </Button>
                    <Button size="sm" className="gap-1.5 text-xs" onClick={() => setOpen(true)}>
                        <Upload className="h-3.5 w-3.5" /> Yuklash
                    </Button>
                </div>
            </div>

            {/* Upload dialog */}
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset() }}>
                <DialogContent className="sm:max-w-[520px]">
                    <DialogHeader>
                        <div className="flex items-center gap-2.5 mb-1">
                            <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", cfg.bg)}>
                                <FileSpreadsheet className={cn("h-4 w-4", cfg.color)} />
                            </div>
                            <DialogTitle>{cfg.label} — Excel yuklash</DialogTitle>
                        </div>
                        <DialogDescription>
                            keys | savol_1 | 1_A…1_D | savol_2 | 2_A…2_D | … | A-SCORE | B-SCORE | C-SCORE | D-SCORE
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col gap-4">
                        {/* Struktura info */}
                        <div className="rounded-lg bg-muted/50 px-4 py-3 text-xs leading-relaxed space-y-1">
                            <p className="font-semibold text-foreground">Excel ustunlar tartibi:</p>
                            <p><span className="font-mono bg-muted px-1 rounded">keys</span> — vaziyat matni (majburiy)</p>
                            <p><span className="font-mono bg-muted px-1 rounded">savol_1</span>, <span className="font-mono bg-muted px-1 rounded">1_A 1_B 1_C 1_D</span> — 1-savol va javoblari</p>
                            <p><span className="font-mono bg-muted px-1 rounded">savol_2</span>, <span className="font-mono bg-muted px-1 rounded">2_A 2_B 2_C 2_D</span> — 2-savol va javoblari</p>
                            <p className="font-semibold text-foreground pt-1">Oxirida (barcha savollarga bir xil):</p>
                            <p><span className="font-mono bg-muted px-1 rounded">A-SCORE B-SCORE C-SCORE D-SCORE</span> — ball belgilash</p>
                        </div>

                        {/* Dropzone */}
                        <div
                            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                            onDragLeave={() => setDragOver(false)}
                            onDrop={(e) => {
                                e.preventDefault()
                                setDragOver(false)
                                const f = e.dataTransfer.files[0]
                                if (f) handleFile(f)
                            }}
                            onClick={() => inputRef.current?.click()}
                            className={cn(
                                "flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 cursor-pointer transition-all",
                                dragOver ? "border-primary bg-primary/5"
                                    : file ? "border-primary/50 bg-primary/5"
                                        : "border-border hover:border-primary/40 hover:bg-muted/30"
                            )}
                        >
                            <input
                                ref={inputRef}
                                type="file"
                                accept=".xlsx,.xls"
                                className="hidden"
                                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
                            />
                            <FileSpreadsheet className={cn("h-10 w-10 mb-3", file ? cfg.color : "text-muted-foreground")} />
                            {file ? (
                                <>
                                    <p className={cn("font-medium text-sm", cfg.color)}>{file.name}</p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {(file.size / 1024).toFixed(1)} KB — o'zgartirish uchun bosing
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p className="font-medium text-sm">Faylni bu yerga tashlang</p>
                                    <p className="text-xs text-muted-foreground mt-1">yoki tanlash uchun bosing (.xlsx, .xls)</p>
                                </>
                            )}
                        </div>

                        {/* Result */}
                        {result && (
                            <div className={cn(
                                "rounded-lg border p-4 flex flex-col gap-2",
                                result.errors.length > 0
                                    ? "border-amber-500/30 bg-amber-500/5"
                                    : "border-emerald-500/30 bg-emerald-500/5"
                            )}>
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                    <span className="text-sm font-medium">{result.message}</span>
                                </div>
                                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                                    <span>Jami qatorlar: <b>{result.parsed.totalRows}</b></span>
                                    <span>Yuklandi: <b className="text-emerald-600">{result.parsed.validCount} keys</b></span>
                                    <span>Savollar: <b className="text-emerald-600">{result.parsed.totalQCount}</b></span>
                                    {result.errors.length > 0 && (
                                        <span>Xato: <b className="text-amber-600">{result.errors.length}</b></span>
                                    )}
                                </div>
                                {result.errors.length > 0 && (
                                    <div className="max-h-24 overflow-y-auto flex flex-col gap-0.5 mt-1">
                                        {result.errors.map((e, i) => (
                                            <p key={i} className="text-xs text-amber-600 flex gap-1.5">
                                                <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" /> {e}
                                            </p>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpen(false)} disabled={uploading}>
                            {result ? "Yopish" : "Bekor qilish"}
                        </Button>
                        {!result && (
                            <Button onClick={handleUpload} disabled={!file || uploading}>
                                {uploading
                                    ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Yuklanmoqda...</>
                                    : <><Upload className="h-4 w-4 mr-2" />Yuklash</>
                                }
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}

// ── Expanded case detail ──────────────────────────────────────────────────────

function CaseDetail({ caseGroup }: { caseGroup: CaseGroup }) {
    const scoreMap: Record<string, number> = {}
    caseGroup.answer_scores.forEach((s) => { scoreMap[s.label] = s.score })

    return (
        <div className="py-4 px-2 flex flex-col gap-4">

            {/* ── Ballar strip — keys darajasida bir xil ── */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Ballar (barcha savolga bir xil):
                </span>
                {caseGroup.answer_scores.map((s) => (
                    <div
                        key={s.label}
                        className="flex items-center gap-1.5 rounded-lg border bg-muted/40 px-2.5 py-1.5"
                    >
                        <Badge
                            variant="outline"
                            className={cn(
                                "text-[10px] font-bold w-5 h-5 flex items-center justify-center shrink-0 p-0",
                                LABEL_COLORS[s.label]
                            )}
                        >
                            {s.label}
                        </Badge>
                        <ScoreBadge score={s.score} />
                    </div>
                ))}
            </div>

            {/* ── Savollar ── */}
            {caseGroup.questions.map((q, qi) => (
                <div key={qi} className="rounded-lg border bg-card overflow-hidden">
                    {/* Savol header */}
                    <div className="px-4 py-3 border-b bg-muted/30">
                        <p className="text-sm font-semibold leading-snug">
                            <span className="text-muted-foreground tabular-nums mr-1.5">{qi + 1}.</span>
                            {q.question_text}
                        </p>
                    </div>

                    {/* Javoblar — vertikal list, overflow yo'q */}
                    <div className="divide-y">
                        {q.answers.map((a) => (
                            <div
                                key={a.label}
                                className="flex items-start gap-3 px-4 py-2.5 hover:bg-muted/20 transition-colors"
                            >
                                {/* Label badge — shrink-0 saqlanadi */}
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "text-[10px] font-bold w-6 h-6 flex items-center justify-center shrink-0 p-0 mt-0.5",
                                        LABEL_COLORS[a.label]
                                    )}
                                >
                                    {a.label}
                                </Badge>

                                {/* Matn — min-w-0 + break-words = hech qachon chiqib ketmaydi */}
                                <span className="flex-1 min-w-0 text-xs leading-relaxed break-words text-foreground">
                                    {a.text}
                                </span>

                                {/* Ball — shrink-0 saqlanadi */}
                                {scoreMap[a.label] !== undefined && (
                                    <div className="shrink-0 ml-2">
                                        <ScoreBadge score={scoreMap[a.label]} />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    )
}

// ── Case Row ──────────────────────────────────────────────────────────────────

interface CaseRowProps {
    caseGroup: CaseGroup
    index: number
    onDelete: (c: CaseGroup) => void
}

function CaseRow({ caseGroup, index, onDelete }: CaseRowProps) {
    const [expanded, setExpanded] = useState(false)
    const cfg = CASE_CFG[caseGroup.case_type]

    return (
        <>
            <TableRow
                className="group/row cursor-pointer hover:bg-muted/40"
                onClick={() => setExpanded(!expanded)}
            >
                <TableCell className="pl-6 text-xs text-muted-foreground tabular-nums w-10">
                    {index}
                </TableCell>
                <TableCell className="w-36">
                    <Badge
                        variant="outline"
                        className={cn("text-[10px] font-semibold", cfg.bg, cfg.color, cfg.border)}
                    >
                        {caseGroup.case_type === "kompetensiya" ? "Kompetensiya" : "Vaziyat"}
                    </Badge>
                </TableCell>
                <TableCell className="max-w-[320px]">
                    <p className={cn("text-sm font-medium leading-snug", expanded ? "" : "line-clamp-2")}>
                        {caseGroup.keys_text}
                    </p>
                </TableCell>
                <TableCell className="text-center w-32">
                    <Badge variant="secondary" className="tabular-nums text-[11px]">
                        {caseGroup.questions.length} ta savol
                    </Badge>
                </TableCell>
                <TableCell className="w-28">
                    {/* Score preview */}
                    <div className="flex gap-1 flex-wrap">
                        {caseGroup.answer_scores.slice(0, 4).map((s) => (
                            <div key={s.label} className="flex items-center gap-0.5">
                                <span className="text-[10px] text-muted-foreground font-mono">{s.label}:</span>
                                <span className={cn(
                                    "text-[10px] font-bold tabular-nums",
                                    s.score > 0 ? "text-emerald-600"
                                        : s.score < 0 ? "text-red-500"
                                            : "text-muted-foreground"
                                )}>
                                    {s.score > 0 ? `+${s.score}` : s.score}
                                </span>
                            </div>
                        ))}
                    </div>
                </TableCell>
                <TableCell className="pr-6 w-20">
                    <div className="flex items-center justify-end gap-1">
                        <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 opacity-0 group-hover/row:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => { e.stopPropagation(); onDelete(caseGroup) }}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                            {expanded
                                ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                : <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            }
                        </Button>
                    </div>
                </TableCell>
            </TableRow>

            {/* Expanded detail */}
            {expanded && (
                <TableRow className="bg-muted/20 hover:bg-muted/20">
                    <TableCell
                        colSpan={6}
                        className="py-0 px-0"
                        style={{ maxWidth: 0 }}
                    >
                        <div className="w-full overflow-hidden px-4">
                            <CaseDetail caseGroup={caseGroup} />
                        </div>
                    </TableCell>
                </TableRow>
            )}
        </>
    )
}

// ── Pagination ────────────────────────────────────────────────────────────────

function PaginationBar({
    pagination,
    onPageChange,
}: {
    pagination: Pagination
    onPageChange: (p: number) => void
}) {
    const { page, totalPages, total, limit } = pagination
    const from = (page - 1) * limit + 1
    const to = Math.min(page * limit, total)

    const getPages = () => {
        const pages: (number | "...")[] = []
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i)
            else if (pages[pages.length - 1] !== "...") pages.push("...")
        }
        return pages
    }

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t">
            <p className="text-xs text-muted-foreground">
                {total} ta keys dan <span className="font-medium">{from}–{to}</span> ko'rsatilmoqda
            </p>
            <div className="flex items-center gap-1">
                <Button
                    variant="outline" size="icon" className="h-8 w-8"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                >
                    <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                {getPages().map((p, i) =>
                    p === "..." ? (
                        <span key={`e-${i}`} className="px-1 text-xs text-muted-foreground">...</span>
                    ) : (
                        <Button
                            key={p}
                            variant={p === page ? "default" : "outline"}
                            size="icon" className="h-8 w-8 text-xs"
                            onClick={() => onPageChange(p as number)}
                        >
                            {p}
                        </Button>
                    )
                )}
                <Button
                    variant="outline" size="icon" className="h-8 w-8"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                >
                    <ChevronRight className="h-3.5 w-3.5" />
                </Button>
            </div>
        </div>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function KeysliTestPage() {
    const params = useParams()
    const router = useRouter()
    const blankId = params.id as string

    const [blank, setBlank] = useState<BlankInfo | null>(null)
    const [blankLoading, setBLoading] = useState(true)
    const [cases, setCases] = useState<CaseGroup[]>([])
    const [pagination, setPagination] = useState<Pagination | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)
    const [counts, setCounts] = useState({ kompetensiya: 0, vaziyat: 0 })

    const [search, setSearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [typeFilter, setTypeFilter] = useState<"all" | CaseType>("all")
    const [page, setPage] = useState(1)

    const [deleteCase, setDeleteCase] = useState<CaseGroup | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [deleteLoading, setDeleteLoading] = useState(false)

    // Debounce search
    useEffect(() => {
        const t = setTimeout(() => { setDebouncedSearch(search); setPage(1) }, 400)
        return () => clearTimeout(t)
    }, [search])

    // Load blank info
    useEffect(() => {
        axiosClient.get(`/api/question-blanks/${blankId}`)
            .then((r) => setBlank(r.data.data))
            .catch(() => toast.error("Test blanki yuklanmadi"))
            .finally(() => setBLoading(false))
    }, [blankId])

    // Load cases
    const fetchCases = useCallback(async () => {
        setLoading(true)
        setError(false)
        try {
            const q = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
            if (debouncedSearch) q.set("search", debouncedSearch)
            if (typeFilter !== "all") q.set("type", typeFilter)

            const res = await axiosClient.get(
                `/api/question-blanks/${blankId}/case-questions?${q}`
            )
            setCases(res.data.data)
            setPagination(res.data.pagination)
            setCounts(res.data.counts ?? { kompetensiya: 0, vaziyat: 0 })
        } catch {
            setError(true)
            toast.error("Ma'lumotlar yuklanmadi")
        } finally {
            setLoading(false)
        }
    }, [blankId, page, debouncedSearch, typeFilter])

    useEffect(() => { fetchCases() }, [fetchCases])

    // Delete
    const handleDelete = async () => {
        if (!deleteCase) return
        setDeleteLoading(true)
        try {
            await axiosClient.delete(
                `/api/question-blanks/${blankId}/case-questions/${deleteCase._id}`
            )
            toast.success(`Keys va ${deleteCase.questions.length} ta savol o'chirildi`)
            setDeleteOpen(false)
            setDeleteCase(null)
            if (cases.length === 1 && page > 1) setPage((p) => p - 1)
            else fetchCases()
            setBlank((b) =>
                b ? { ...b, question_count: Math.max(0, b.question_count - deleteCase.questions.length) } : b
            )
        } catch {
            toast.error("O'chirishda xato")
        } finally {
            setDeleteLoading(false)
        }
    }

    const totalCases = counts.kompetensiya + counts.vaziyat

    return (
        <div className="flex flex-col gap-6">
            {/* ── Header ── */}
            <div className="flex items-start gap-3">
                <Button
                    variant="ghost" size="icon"
                    className="h-9 w-9 shrink-0 mt-0.5"
                    onClick={() => router.back()}
                >
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1 min-w-0">
                    {blankLoading ? (
                        <>
                            <Skeleton className="h-7 w-52 mb-1" />
                            <Skeleton className="h-4 w-72" />
                        </>
                    ) : (
                        <>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-2xl font-bold tracking-tight">
                                    {blank?.question_name}
                                </h1>
                                <Badge
                                    variant="outline"
                                    className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[11px]"
                                >
                                    <BookOpenCheck className="h-3 w-3 mr-1" /> Keysli test
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-0.5">
                                {blank?.question_description || "Tavsif yo'q"}
                            </p>
                        </>
                    )}
                </div>
            </div>

            {/* ── 2 ta Upload Section ── */}
            <div className="flex flex-col gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                    Keys yuklash
                </p>
                <UploadSection
                    caseType="kompetensiya"
                    blankId={blankId}
                    count={counts.kompetensiya}
                    onSuccess={fetchCases}
                />
                <UploadSection
                    caseType="vaziyat"
                    blankId={blankId}
                    count={counts.vaziyat}
                    onSuccess={fetchCases}
                />
            </div>

            <Separator />

            {/* ── Stats ── */}
            <div className="flex flex-wrap items-center gap-6 rounded-lg border bg-card px-5 py-3">
                <div>
                    <p className="text-xs text-muted-foreground">Jami keys</p>
                    <p className="text-xl font-bold">{totalCases}</p>
                </div>
                <div className="h-8 w-px bg-border" />
                <div>
                    <p className="text-xs text-muted-foreground">Kompetensiya</p>
                    <p className="text-xl font-bold text-blue-600">{counts.kompetensiya}</p>
                </div>
                <div className="h-8 w-px bg-border" />
                <div>
                    <p className="text-xs text-muted-foreground">Vaziyat</p>
                    <p className="text-xl font-bold text-emerald-600">{counts.vaziyat}</p>
                </div>
                <div className="h-8 w-px bg-border" />
                <div>
                    <p className="text-xs text-muted-foreground">Jami savollar</p>
                    <p className="text-xl font-bold">{blank?.question_count ?? 0}</p>
                </div>
            </div>

            {/* ── Toolbar ── */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Keys yoki savol qidirish..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 w-full sm:w-[260px] pl-8 text-sm"
                        />
                    </div>
                    <Button
                        variant="ghost" size="icon" className="h-8 w-8"
                        onClick={fetchCases} disabled={loading}
                    >
                        <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                    </Button>
                </div>

                {/* Filter tabs */}
                <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-1">
                    {([
                        { value: "all", label: "Barchasi" },
                        { value: "kompetensiya", label: "Kompetensiya" },
                        { value: "vaziyat", label: "Vaziyat" },
                    ] as { value: "all" | CaseType; label: string }[]).map((f) => (
                        <button
                            key={f.value}
                            onClick={() => { setTypeFilter(f.value); setPage(1) }}
                            className={cn(
                                "rounded-md px-3 py-1 text-xs font-medium transition-all",
                                typeFilter === f.value
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Table ── */}
            {error && !loading ? (
                <div className="flex flex-col items-center justify-center rounded-xl border bg-card py-12 gap-3 text-center">
                    <AlertCircle className="h-8 w-8 text-destructive" />
                    <p className="font-semibold">Xato yuz berdi</p>
                    <Button variant="outline" size="sm" onClick={fetchCases} className="gap-2">
                        <RefreshCw className="h-3.5 w-3.5" /> Qayta urinish
                    </Button>
                </div>
            ) : (
                <div className="rounded-lg border bg-card overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="pl-6 w-10 font-semibold">№</TableHead>
                                <TableHead className="w-36 font-semibold">Turi</TableHead>
                                <TableHead className="font-semibold">Keys matni</TableHead>
                                <TableHead className="text-center w-32 font-semibold">Savollar</TableHead>
                                <TableHead className="w-28 font-semibold">Ballar</TableHead>
                                <TableHead className="pr-6 w-20 font-semibold text-right">Amal</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell className="pl-6"><Skeleton className="h-4 w-6" /></TableCell>
                                        <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-full max-w-xs" /></TableCell>
                                        <TableCell className="text-center"><Skeleton className="h-5 w-16 mx-auto rounded-full" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                        <TableCell className="pr-6"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                                    </TableRow>
                                ))
                            ) : cases.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                        {search
                                            ? "Keys topilmadi"
                                            : "Hali keys yuklanmagan. Yuqoridagi tugmani bosing."
                                        }
                                    </TableCell>
                                </TableRow>
                            ) : (
                                cases.map((cg, i) => (
                                    <CaseRow
                                        key={cg._id}
                                        caseGroup={cg}
                                        index={(page - 1) * PAGE_LIMIT + i + 1}
                                        onDelete={(c) => { setDeleteCase(c); setDeleteOpen(true) }}
                                    />
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {pagination && pagination.totalPages > 1 && !loading && (
                        <PaginationBar pagination={pagination} onPageChange={setPage} />
                    )}
                </div>
            )}

            {/* ── Delete dialog ── */}
            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Keys guruhini o'chirish</AlertDialogTitle>
                        <AlertDialogDescription>
                            Bu keys va unga biriktirilgan{" "}
                            <span className="font-semibold">
                                {deleteCase?.questions.length} ta savol
                            </span>{" "}
                            ham o'chiriladi. Bu amalni ortga qaytarib bo'lmaydi.
                            <p className="mt-2 text-sm font-medium text-foreground line-clamp-2">
                                {deleteCase?.keys_text}
                            </p>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteLoading}>Bekor qilish</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={deleteLoading}
                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                        >
                            {deleteLoading
                                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />O'chirilmoqda...</>
                                : "O'chirish"
                            }
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
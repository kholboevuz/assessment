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
import { Progress } from "@/components/ui/progress"
import {
    ArrowLeft, Upload, Search, Trash2, RefreshCw,
    FileSpreadsheet, ChevronLeft, ChevronRight,
    Loader2, AlertCircle, CheckCircle2, Download,
    ListChecks, Eye,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"


// ── Types ─────────────────────────────────────────────────────────────────────

interface Answer {
    label: "A" | "B" | "C" | "D" | "E"
    text: string
    score: number
}

interface Question {
    _id: string
    question_text: string
    answers: Answer[]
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

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 20

const LABEL_COLORS: Record<string, string> = {
    A: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    B: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    C: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    D: "bg-violet-500/10 text-violet-600 border-violet-500/20",
    E: "bg-rose-500/10 text-rose-600 border-rose-500/20",
}

// ── Score badge ───────────────────────────────────────────────────────────────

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

// ── Skeleton row ──────────────────────────────────────────────────────────────

function RowSkeleton() {
    return (
        <TableRow>
            <TableCell className="pl-6"><Skeleton className="h-4 w-8" /></TableCell>
            <TableCell><Skeleton className="h-4 w-full max-w-[300px]" /></TableCell>
            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
            <TableCell className="pr-6"><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
        </TableRow>
    )
}

// ── Upload Dialog ─────────────────────────────────────────────────────────────

interface UploadDialogProps {
    open: boolean
    onOpenChange: (v: boolean) => void
    blankId: string
    onSuccess: () => void
}

interface UploadResult {
    message: string
    parsed: { total: number; valid: number }
    errors: string[]
}

function UploadDialog({ open, onOpenChange, blankId, onSuccess }: UploadDialogProps) {
    const [file, setFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [result, setResult] = useState<UploadResult | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    const reset = () => { setFile(null); setResult(null) }

    const handleFile = (f: File) => {
        const ext = f.name.split(".").pop()?.toLowerCase()
        if (!["xlsx", "xls"].includes(ext ?? "")) {
            toast.error("Faqat .xlsx yoki .xls fayl qabul qilinadi")
            return
        }
        setFile(f)
        setResult(null)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setDragOver(false)
        const f = e.dataTransfer.files[0]
        if (f) handleFile(f)
    }

    const handleUpload = async () => {
        if (!file) return
        setUploading(true)
        try {
            const fd = new FormData()
            fd.append("file", file)
            const res = await axiosClient.post<UploadResult>(
                `/api/question-blanks/${blankId}/questions/upload`,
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

    const handleDownloadTemplate = () => {
        window.open("/savollar_namuna.xlsx", "_blank")
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <div className="flex items-center gap-2.5 mb-1">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                            <FileSpreadsheet className="h-4 w-4 text-primary" />
                        </div>
                        <DialogTitle>Excel orqali savollar yuklash</DialogTitle>
                    </div>
                    <DialogDescription>
                        Belgilangan Excel formatida savollarni yuklang
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4">
                    {/* Template download */}
                    <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-3">
                        <div>
                            <p className="text-sm font-medium">Namuna shablon</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                question | A | B | C | D | E | A-SCORE | B-SCORE | ...
                            </p>
                        </div>
                        <Button variant="outline" size="sm" onClick={handleDownloadTemplate} className="gap-1.5 shrink-0">
                            <Download className="h-3.5 w-3.5" /> Yuklash
                        </Button>
                    </div>

                    {/* Drop zone */}
                    <div
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleDrop}
                        onClick={() => inputRef.current?.click()}
                        className={cn(
                            "flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 cursor-pointer transition-all",
                            dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30",
                            file && "border-primary/50 bg-primary/5"
                        )}
                    >
                        <input
                            ref={inputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            className="hidden"
                            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
                        />
                        <FileSpreadsheet className={cn("h-10 w-10 mb-3", file ? "text-primary" : "text-muted-foreground")} />
                        {file ? (
                            <>
                                <p className="font-medium text-sm text-primary">{file.name}</p>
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

                    {/* Upload result */}
                    {result && (
                        <div className={cn(
                            "rounded-lg border p-4 flex flex-col gap-2",
                            result.errors.length > 0 ? "border-amber-500/30 bg-amber-500/5" : "border-emerald-500/30 bg-emerald-500/5"
                        )}>
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                <span className="text-sm font-medium">{result.message}</span>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span>Jami: <b>{result.parsed.total}</b></span>
                                <span>Yuklandi: <b className="text-emerald-600">{result.parsed.valid}</b></span>
                                {result.errors.length > 0 && (
                                    <span>Xato: <b className="text-amber-600">{result.errors.length}</b></span>
                                )}
                            </div>
                            {result.errors.length > 0 && (
                                <div className="mt-1 max-h-24 overflow-y-auto flex flex-col gap-0.5">
                                    {result.errors.map((e, i) => (
                                        <p key={i} className="text-xs text-amber-600 flex gap-1.5">
                                            <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" />
                                            {e}
                                        </p>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={uploading}>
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
    )
}

// ── Question Detail Dialog ────────────────────────────────────────────────────

function QuestionDetailDialog({
    question, open, onOpenChange,
}: { question: Question | null; open: boolean; onOpenChange: (v: boolean) => void }) {
    if (!question) return null
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle className="text-base leading-snug">{question.question_text}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-2 mt-2">
                    {question.answers.map((a) => (
                        <div key={a.label} className="flex items-center gap-3 rounded-lg border p-3">
                            <Badge variant="outline" className={cn("text-xs font-bold w-7 h-7 flex items-center justify-center shrink-0", LABEL_COLORS[a.label])}>
                                {a.label}
                            </Badge>
                            <span className="flex-1 text-sm">{a.text}</span>
                            <ScoreBadge score={a.score} />
                        </div>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    )
}

// ── Pagination ────────────────────────────────────────────────────────────────

function PaginationBar({ pagination, onPageChange }: { pagination: Pagination; onPageChange: (p: number) => void }) {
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
                {total} ta savoldan <span className="font-medium">{from}–{to}</span> ko'rsatilmoqda
            </p>
            <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                {getPages().map((p, i) =>
                    p === "..." ? (
                        <span key={`e-${i}`} className="px-1 text-xs text-muted-foreground">...</span>
                    ) : (
                        <Button key={p} variant={p === page ? "default" : "outline"} size="icon" className="h-8 w-8 text-xs" onClick={() => onPageChange(p as number)}>
                            {p}
                        </Button>
                    )
                )}
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
                    <ChevronRight className="h-3.5 w-3.5" />
                </Button>
            </div>
        </div>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function QuestionsInnerPage() {
    const params = useParams()
    const router = useRouter()
    const blankId = params.id as string

    const [blank, setBlank] = useState<BlankInfo | null>(null)
    const [questions, setQuestions] = useState<Question[]>([])
    const [pagination, setPagination] = useState<Pagination | null>(null)
    const [loading, setLoading] = useState(true)
    const [blankLoading, setBlankLoading] = useState(true)
    const [error, setError] = useState(false)

    const [search, setSearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [page, setPage] = useState(1)

    const [uploadOpen, setUploadOpen] = useState(false)
    const [detailQ, setDetailQ] = useState<Question | null>(null)
    const [detailOpen, setDetailOpen] = useState(false)
    const [deleteQ, setDeleteQ] = useState<Question | null>(null)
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
            .catch(() => toast.error("Test blanki ma'lumotlari yuklanmadi"))
            .finally(() => setBlankLoading(false))
    }, [blankId])

    // Load questions
    const fetchQuestions = useCallback(async () => {
        setLoading(true)
        setError(false)
        try {
            const q = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
            if (debouncedSearch) q.set("search", debouncedSearch)
            const res = await axiosClient.get(`/api/question-blanks/${blankId}/questions?${q}`)
            setQuestions(res.data.data)
            setPagination(res.data.pagination)
        } catch {
            setError(true)
            toast.error("Savollarni yuklashda xato")
        } finally {
            setLoading(false)
        }
    }, [blankId, page, debouncedSearch])

    useEffect(() => { fetchQuestions() }, [fetchQuestions])

    // Delete
    const handleDelete = async () => {
        if (!deleteQ) return
        setDeleteLoading(true)
        try {
            await axiosClient.delete(`/api/question-blanks/${blankId}/questions/${deleteQ._id}`)
            toast.success("Savol o'chirildi")
            setDeleteOpen(false)
            setDeleteQ(null)
            if (questions.length === 1 && page > 1) setPage((p) => p - 1)
            else fetchQuestions()
            // blank count
            setBlank((b) => b ? { ...b, question_count: Math.max(0, b.question_count - 1) } : b)
        } catch {
            toast.error("O'chirishda xato")
        } finally {
            setDeleteLoading(false)
        }
    }

    return (
        <div className="flex flex-col gap-6">
            {/* ── Header ── */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                    <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 mt-0.5" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        {blankLoading ? (
                            <>
                                <Skeleton className="h-7 w-48 mb-1" />
                                <Skeleton className="h-4 w-64" />
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-2">
                                    <h1 className="text-2xl font-bold tracking-tight">{blank?.question_name}</h1>
                                    <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-[11px]">
                                        <ListChecks className="h-3 w-3 mr-1" /> Oddiy test
                                    </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mt-0.5">{blank?.question_description || "Tavsif yo'q"}</p>
                            </>
                        )}
                    </div>
                </div>

                <Button onClick={() => setUploadOpen(true)} className="gap-2 self-start sm:self-auto shrink-0">
                    <Upload className="h-4 w-4" /> Excel yuklash
                </Button>
            </div>

            {/* ── Stat strip ── */}
            <div className="flex items-center gap-6 rounded-lg border bg-card px-5 py-3">
                <div>
                    <p className="text-xs text-muted-foreground">Jami savollar</p>
                    <p className="text-xl font-bold">{blankLoading ? "—" : blank?.question_count ?? 0}</p>
                </div>
                {pagination && !loading && (
                    <>
                        <div className="h-8 w-px bg-border" />
                        <div>
                            <p className="text-xs text-muted-foreground">Ko'rsatilmoqda</p>
                            <p className="text-xl font-bold">{questions.length}</p>
                        </div>
                        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                            <Progress value={(questions.length / (blank?.question_count || 1)) * 100} className="h-1.5 w-24" />
                            <span>{blank?.question_count} ta</span>
                        </div>
                    </>
                )}
            </div>

            {/* ── Toolbar ── */}
            <div className="flex items-center gap-2">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                        placeholder="Savol qidirish..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-8 pl-8 text-sm"
                    />
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchQuestions} disabled={loading} title="Yangilash">
                    <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                </Button>
            </div>

            {/* ── Table ── */}
            {error && !loading ? (
                <div className="flex flex-col items-center justify-center rounded-xl border bg-card py-12 gap-3 text-center">
                    <AlertCircle className="h-8 w-8 text-destructive" />
                    <p className="font-semibold">Xato yuz berdi</p>
                    <Button variant="outline" size="sm" onClick={fetchQuestions} className="gap-2">
                        <RefreshCw className="h-3.5 w-3.5" /> Qayta urinish
                    </Button>
                </div>
            ) : (
                <div className="rounded-lg border bg-card overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="pl-6 w-12 font-semibold">№</TableHead>
                                <TableHead className="font-semibold">Savol</TableHead>
                                {(["A", "B", "C", "D", "E"] as const).map((l) => (
                                    <TableHead key={l} className="font-semibold text-center w-[120px]">
                                        <Badge variant="outline" className={cn("text-[10px] font-bold", LABEL_COLORS[l])}>
                                            {l}
                                        </Badge>
                                    </TableHead>
                                ))}
                                <TableHead className="pr-6 font-semibold text-right w-20">Amal</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                Array.from({ length: 8 }).map((_, i) => <RowSkeleton key={i} />)
                            ) : questions.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                                        {search ? "Savol topilmadi" : "Hali savollar qo'shilmagan. Excel yuklang."}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                questions.map((q, i) => (
                                    <TableRow key={q._id} className="group/row">
                                        <TableCell className="pl-6 text-xs text-muted-foreground tabular-nums">
                                            {(page - 1) * PAGE_LIMIT + i + 1}
                                        </TableCell>
                                        <TableCell className="max-w-[260px]">
                                            <p className="text-sm font-medium line-clamp-2 leading-snug">{q.question_text}</p>
                                        </TableCell>
                                        {(["A", "B", "C", "D", "E"] as const).map((label) => {
                                            const answer = q.answers.find((a) => a.label === label)
                                            return (
                                                <TableCell key={label} className="text-center">
                                                    {answer ? (
                                                        <div className="flex flex-col items-center gap-1">
                                                            <p className="text-xs text-muted-foreground line-clamp-1 max-w-[100px]" title={answer.text}>
                                                                {answer.text}
                                                            </p>
                                                            <ScoreBadge score={answer.score} />
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground/40">—</span>
                                                    )}
                                                </TableCell>
                                            )
                                        })}
                                        <TableCell className="pr-6">
                                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover/row:opacity-100 transition-opacity">
                                                <Button
                                                    variant="ghost" size="icon" className="h-8 w-8"
                                                    onClick={() => { setDetailQ(q); setDetailOpen(true) }}
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    variant="ghost" size="icon"
                                                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                                    onClick={() => { setDeleteQ(q); setDeleteOpen(true) }}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {pagination && pagination.totalPages > 1 && !loading && (
                        <PaginationBar pagination={pagination} onPageChange={setPage} />
                    )}
                </div>
            )}

            {/* ── Dialogs ── */}
            <UploadDialog
                open={uploadOpen}
                onOpenChange={setUploadOpen}
                blankId={blankId}
                onSuccess={() => { fetchQuestions(); setBlank((b) => b ? { ...b, question_count: b.question_count } : b) }}
            />

            <QuestionDetailDialog question={detailQ} open={detailOpen} onOpenChange={setDetailOpen} />

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Savolni o'chirish</AlertDialogTitle>
                        <AlertDialogDescription>
                            Bu savolni o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.
                            <p className="mt-2 font-medium text-foreground line-clamp-2">{deleteQ?.question_text}</p>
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
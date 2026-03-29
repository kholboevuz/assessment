/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @next/next/no-img-element */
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
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
    ArrowLeft, Plus, Trash2, Search, Users,
    Upload, Download, FileSpreadsheet,
    RefreshCw, Loader2, ChevronLeft, ChevronRight,
    UserCheck, AlertCircle, CheckCircle2,
    CreditCard, Calendar,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"


// ── Types ─────────────────────────────────────────────────────────────────────

interface Participant {
    _id: string
    group_id: string
    pinfl: string
    document: string
    birth_date: string
    full_name_lat: string
    full_name_cyr: string
    first_name: string
    last_name: string
    middle_name: string
    birth_place: string
    nationality: string
    sex: number
    createdAt: string
}

interface Pagination {
    total: number; page: number; limit: number; totalPages: number
}

interface GroupInfo {
    _id: string
    name: string
    subject: string
    studentsCount: number
}

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 20

// ── Avatar initials ───────────────────────────────────────────────────────────

function getInitials(name: string) {
    const p = name.trim().split(/\s+/)
    return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase()
}

const AVATAR_COLORS = [
    "bg-blue-500/15 text-blue-700",
    "bg-violet-500/15 text-violet-700",
    "bg-emerald-500/15 text-emerald-700",
    "bg-amber-500/15 text-amber-700",
    "bg-rose-500/15 text-rose-700",
    "bg-cyan-500/15 text-cyan-700",
]

// ── Manual Add Dialog ─────────────────────────────────────────────────────────

interface AddDialogProps {
    open: boolean
    onOpenChange: (v: boolean) => void
    groupId: string
    onSuccess: () => void
}

function AddDialog({ open, onOpenChange, groupId, onSuccess }: AddDialogProps) {
    const [pinfl, setPinfl] = useState("")
    const [document_, setDocument] = useState("")
    const [birthDate, setBirthDate] = useState("")
    const [loading, setLoading] = useState(false)
    const [fetchedName, setFetchedName] = useState("")

    const reset = () => {
        setPinfl(""); setDocument(""); setBirthDate(""); setFetchedName("")
    }

    const handlePinflChange = (v: string) => {
        setPinfl(v.replace(/\D/g, "").slice(0, 14))
        setFetchedName("")
    }

    const handleDocChange = (v: string) => {
        // Dastlabki 2 harf, keyin raqam
        const raw = v.toUpperCase().replace(/\s/g, "")
        let result = ""
        for (let i = 0; i < raw.length && result.length < 9; i++) {
            const ch = raw[i]
            if (result.length < 2) { if (/[A-Z]/.test(ch)) result += ch }
            else { if (/[0-9]/.test(ch)) result += ch }
        }
        setDocument(result)
        setFetchedName("")
    }

    const isValid = pinfl.length === 14 && document_.length >= 5 && /^\d{4}-\d{2}-\d{2}$/.test(birthDate)

    const handleAdd = async () => {
        if (!isValid) return
        setLoading(true)
        try {
            const res = await axiosClient.post(`/api/groups/${groupId}/participants`, {
                pinfl,
                document: document_,
                birth_date: birthDate,
            })
            const name = res.data?.data?.full_name_lat ?? ""
            setFetchedName(name)
            toast.success(`${name || "Ishtirokchi"} guruhga qo'shildi`)
            reset()
            onOpenChange(false)
            onSuccess()
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })
                ?.response?.data?.message ?? "Qo'shishda xato"
            toast.error(msg)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
            <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                    <div className="flex items-center gap-2.5 mb-1">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                            <UserCheck className="h-4 w-4 text-primary" />
                        </div>
                        <DialogTitle>Ishtirokchi qo'shish</DialogTitle>
                    </div>
                    <DialogDescription>
                        PINFL, passport seriyasi va tug'ilgan sanani kiriting. Qolgan ma'lumotlar avtomatik olinadi.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-1">
                    {/* PINFL */}
                    <div className="grid gap-1.5">
                        <Label htmlFor="pinfl">
                            PINFL <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <Input
                                id="pinfl"
                                placeholder="14 ta raqam"
                                value={pinfl}
                                onChange={(e) => handlePinflChange(e.target.value)}
                                inputMode="numeric"
                                maxLength={14}
                                disabled={loading}
                                className="font-mono tracking-widest pr-14"
                            />
                            <span className={cn(
                                "absolute right-3 top-1/2 -translate-y-1/2 text-xs tabular-nums",
                                pinfl.length === 14 ? "text-emerald-600" : "text-muted-foreground"
                            )}>
                                {pinfl.length}/14
                            </span>
                        </div>
                    </div>

                    {/* Passport */}
                    <div className="grid gap-1.5">
                        <Label htmlFor="doc">
                            Passport seriyasi <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                                id="doc"
                                placeholder="AC1234567"
                                value={document_.length > 2 ? `${document_.slice(0, 2)} ${document_.slice(2)}` : document_}
                                onChange={(e) => handleDocChange(e.target.value)}
                                disabled={loading}
                                className="font-mono tracking-widest pl-9 uppercase"
                                maxLength={10}
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">Masalan: AC 1234567 yoki FB 0758017</p>
                    </div>

                    {/* Birth date */}
                    <div className="grid gap-1.5">
                        <Label htmlFor="bdate">
                            Tug'ilgan sana <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                                id="bdate"
                                type="date"
                                value={birthDate}
                                onChange={(e) => setBirthDate(e.target.value)}
                                disabled={loading}
                                className="pl-9"
                            />
                        </div>
                    </div>

                    {/* Info */}
                    <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
                        <p>Ma'lumotlar IIP DSBA tizimidan avtomatik olinadi:</p>
                        <p className="mt-1 font-medium text-foreground">To'liq ismi, rasmga, millati va boshqa ma'lumotlar</p>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Bekor qilish
                    </Button>
                    <Button onClick={handleAdd} disabled={!isValid || loading}>
                        {loading
                            ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Tekshirilmoqda...</>
                            : <><Plus className="h-4 w-4 mr-2" />Qo'shish</>
                        }
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// ── Excel Upload Dialog ───────────────────────────────────────────────────────

interface UploadResult {
    message: string
    result: { totalRows: number; validParsed: number; added: number; skipped: number; failed: number }
    errors: string[]
}

interface UploadDialogProps {
    open: boolean
    onOpenChange: (v: boolean) => void
    groupId: string
    onSuccess: () => void
}

function UploadDialog({ open, onOpenChange, groupId, onSuccess }: UploadDialogProps) {
    const [file, setFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [result, setResult] = useState<UploadResult | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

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
            const res = await axiosClient.post<UploadResult>(
                `/api/groups/${groupId}/participants/upload`,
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
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <div className="flex items-center gap-2.5 mb-1">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                            <FileSpreadsheet className="h-4 w-4 text-primary" />
                        </div>
                        <DialogTitle>Excel orqali yuklash</DialogTitle>
                    </div>
                    <DialogDescription>
                        pinfl | document | birth_date — har bir ishtirokchi uchun IIP tizimiga avtomatik so'rov yuboriladi
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-4">
                    {/* Template */}
                    <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-3">
                        <div>
                            <p className="text-sm font-medium">Namuna shablon</p>
                            <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                                pinfl | document | birth_date
                            </p>
                        </div>
                        <Button
                            variant="outline" size="sm" className="gap-1.5 shrink-0"
                            onClick={() => window.open("/ishtirokchilar_shablon.xlsx", "_blank")}
                        >
                            <Download className="h-3.5 w-3.5" /> Yuklash
                        </Button>
                    </div>

                    {/* Warning */}
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-700 dark:text-amber-400">
                        <p className="font-semibold mb-1">Diqqat:</p>
                        <p>Har bir qator uchun IIP API ga alohida so'rov yuboriladi. Ko'p ishtirokchi bo'lsa biroz vaqt ketadi.</p>
                    </div>

                    {/* Dropzone */}
                    <div
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
                        onClick={() => inputRef.current?.click()}
                        className={cn(
                            "flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 cursor-pointer transition-all",
                            dragOver ? "border-primary bg-primary/5"
                                : file ? "border-primary/50 bg-primary/5"
                                    : "border-border hover:border-primary/40 hover:bg-muted/30"
                        )}
                    >
                        <input
                            ref={inputRef} type="file" accept=".xlsx,.xls" className="hidden"
                            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
                        />
                        <FileSpreadsheet className={cn("h-10 w-10 mb-3", file ? "text-primary" : "text-muted-foreground")} />
                        {file ? (
                            <>
                                <p className="font-medium text-sm text-primary">{file.name}</p>
                                <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                            </>
                        ) : (
                            <>
                                <p className="font-medium text-sm">Faylni bu yerga tashlang</p>
                                <p className="text-xs text-muted-foreground mt-1">yoki bosing (.xlsx, .xls)</p>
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
                            <div className="flex flex-wrap gap-3 text-xs">
                                <span className="text-muted-foreground">Jami: <b>{result.result.totalRows}</b></span>
                                <span className="text-emerald-600">Qo'shildi: <b>{result.result.added}</b></span>
                                {result.result.skipped > 0 && (
                                    <span className="text-amber-600">O'tkazildi: <b>{result.result.skipped}</b></span>
                                )}
                                {result.result.failed > 0 && (
                                    <span className="text-red-600">Xato: <b>{result.result.failed}</b></span>
                                )}
                            </div>
                            {result.errors.length > 0 && (
                                <div className="max-h-28 overflow-y-auto flex flex-col gap-0.5 mt-1">
                                    {result.errors.slice(0, 10).map((e, i) => (
                                        <p key={i} className="text-xs text-amber-700 flex gap-1.5">
                                            <AlertCircle className="h-3 w-3 shrink-0 mt-0.5" /> {e}
                                        </p>
                                    ))}
                                    {result.errors.length > 10 && (
                                        <p className="text-xs text-muted-foreground">
                                            +{result.errors.length - 10} ta xato...
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Progress info while uploading */}
                    {uploading && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                            IIP tizimidan ma'lumotlar olinmoqda... Iltimos kuting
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

// ── Row skeleton ──────────────────────────────────────────────────────────────

function RowSkeleton() {
    return (
        <TableRow>
            <TableCell className="pl-6 w-10"><Skeleton className="h-4 w-6" /></TableCell>
            <TableCell>
                <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                    <div className="flex flex-col gap-1">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-28" />
                    </div>
                </div>
            </TableCell>
            <TableCell className="hidden sm:table-cell"><Skeleton className="h-3 w-32 font-mono" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-3 w-24" /></TableCell>
            <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
            <TableCell className="pr-6"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
        </TableRow>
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
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t">
            <p className="text-xs text-muted-foreground">
                {total} ta ishtirokchidan <span className="font-medium">{from}–{to}</span> ko'rsatilmoqda
            </p>
            <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                {getPages().map((p, i) =>
                    p === "..." ? <span key={`e-${i}`} className="px-1 text-xs text-muted-foreground">...</span> : (
                        <Button key={p} variant={p === page ? "default" : "outline"} size="icon" className="h-8 w-8 text-xs" onClick={() => onPageChange(p as number)}>{p}</Button>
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

export default function GroupParticipantsPage() {
    const params = useParams()
    const router = useRouter()
    const groupId = params.id as string

    const [group, setGroup] = useState<GroupInfo | null>(null)
    const [groupLoading, setGroupLoading] = useState(true)
    const [participants, setParticipants] = useState<Participant[]>([])
    const [pagination, setPagination] = useState<Pagination | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const [search, setSearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [page, setPage] = useState(1)

    const [addOpen, setAddOpen] = useState(false)
    const [uploadOpen, setUploadOpen] = useState(false)
    const [deleteP, setDeleteP] = useState<Participant | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [deleteLoading, setDeleteLoading] = useState(false)

    // Debounce
    useEffect(() => {
        const t = setTimeout(() => { setDebouncedSearch(search); setPage(1) }, 400)
        return () => clearTimeout(t)
    }, [search])

    // Group info
    useEffect(() => {
        axiosClient.get(`/api/groups/${groupId}`)
            .then((r) => setGroup(r.data.data))
            .catch(() => toast.error("Guruh ma'lumotlari yuklanmadi"))
            .finally(() => setGroupLoading(false))
    }, [groupId])

    // Participants
    const fetchParticipants = useCallback(async () => {
        setLoading(true); setError(false)
        try {
            const q = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
            if (debouncedSearch) q.set("search", debouncedSearch)
            const res = await axiosClient.get(`/api/groups/${groupId}/participants?${q}`)
            setParticipants(res.data.data)
            setPagination(res.data.pagination)
        } catch {
            setError(true)
            toast.error("Ishtirokchilarni yuklashda xato")
        } finally {
            setLoading(false)
        }
    }, [groupId, page, debouncedSearch])

    useEffect(() => { fetchParticipants() }, [fetchParticipants])

    // Delete
    const handleDelete = async () => {
        if (!deleteP) return
        setDeleteLoading(true)
        try {
            await axiosClient.delete(`/api/groups/${groupId}/participants/${deleteP._id}`)
            toast.success(`${deleteP.full_name_lat || "Ishtirokchi"} guruhdan chiqarildi`)
            setDeleteOpen(false); setDeleteP(null)
            if (participants.length === 1 && page > 1) setPage((p) => p - 1)
            else fetchParticipants()
            setGroup((g) => g ? { ...g, studentsCount: Math.max(0, g.studentsCount - 1) } : g)
        } catch {
            toast.error("O'chirishda xato")
        } finally { setDeleteLoading(false) }
    }

    return (
        <div className="flex flex-col gap-6">
            {/* ── Header ── */}
            <div className="flex items-start gap-3">
                <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 mt-0.5" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1 min-w-0">
                    {groupLoading ? (
                        <><Skeleton className="h-7 w-40 mb-1" /><Skeleton className="h-4 w-60" /></>
                    ) : (
                        <>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-2xl font-bold tracking-tight">{group?.name}</h1>
                                <Badge variant="outline" className="text-[11px]">{group?.subject}</Badge>
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-sm text-muted-foreground">
                                <Users className="h-3.5 w-3.5" />
                                <span>{group?.studentsCount ?? 0} ta ishtirokchi</span>
                            </div>
                        </>
                    )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => setUploadOpen(true)}>
                        <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
                    </Button>
                    <Button size="sm" className="gap-2" onClick={() => setAddOpen(true)}>
                        <Plus className="h-4 w-4" /> Qo'shish
                    </Button>
                </div>
            </div>

            {/* ── Table ── */}
            <div className="rounded-lg border bg-card">
                {/* Toolbar */}
                <div className="flex items-center gap-2 p-4 border-b">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Ism, PINFL yoki passport bo'yicha..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 pl-8 text-sm"
                        />
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchParticipants} disabled={loading}>
                        <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                    </Button>
                    {pagination && !loading && (
                        <span className="text-xs text-muted-foreground ml-auto">
                            {pagination.total} ta
                        </span>
                    )}
                </div>

                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-6 w-10 font-semibold">№</TableHead>
                            <TableHead className="font-semibold">F.I.O</TableHead>
                            <TableHead className="font-semibold hidden sm:table-cell">PINFL</TableHead>
                            <TableHead className="font-semibold hidden md:table-cell">Passport</TableHead>
                            <TableHead className="font-semibold hidden lg:table-cell">Jinsi</TableHead>
                            <TableHead className="pr-6 font-semibold text-right w-16">Amal</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 8 }).map((_, i) => <RowSkeleton key={i} />)
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <p className="text-sm text-muted-foreground">Yuklashda xato</p>
                                        <Button variant="outline" size="sm" onClick={fetchParticipants} className="gap-2">
                                            <RefreshCw className="h-3.5 w-3.5" /> Qayta urinish
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : participants.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                                            <Users className="h-6 w-6 text-muted-foreground" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-sm">Ishtirokchilar yo'q</p>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                {search ? "Qidiruv bo'yicha topilmadi" : "Qo'shish tugmasini bosing"}
                                            </p>
                                        </div>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            participants.map((p, i) => {
                                const initials = getInitials(p.full_name_lat || p.pinfl)
                                const colorCls = AVATAR_COLORS[(p.pinfl.charCodeAt(0) || 0) % AVATAR_COLORS.length]
                                return (
                                    <TableRow key={p._id} className="group/row hover:bg-muted/40">
                                        <TableCell className="pl-6 text-xs text-muted-foreground tabular-nums">
                                            {(page - 1) * PAGE_LIMIT + i + 1}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className={cn(
                                                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                                                    colorCls
                                                )}>
                                                    {initials}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold truncate leading-tight">
                                                        {p.full_name_lat || "—"}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground truncate">
                                                        {p.full_name_cyr || p.birth_date}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell">
                                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                                {p.pinfl}
                                            </span>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-xs font-mono font-semibold">{p.document}</span>
                                                <span className="text-[11px] text-muted-foreground tabular-nums">{p.birth_date}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden lg:table-cell">
                                            <Badge variant={p.sex === 1 ? "outline" : "secondary"} className="text-[11px]">
                                                {p.sex === 1 ? "Erkak" : "Ayol"}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="pr-6">
                                            <Button
                                                variant="ghost" size="icon"
                                                className="h-8 w-8 ml-auto opacity-0 group-hover/row:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                                                onClick={() => { setDeleteP(p); setDeleteOpen(true) }}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        )}
                    </TableBody>
                </Table>

                {pagination && pagination.totalPages > 1 && !loading && (
                    <PaginationBar pagination={pagination} onPageChange={setPage} />
                )}
            </div>

            {/* ── Dialogs ── */}
            <AddDialog
                open={addOpen}
                onOpenChange={setAddOpen}
                groupId={groupId}
                onSuccess={() => { fetchParticipants(); setGroup((g) => g ? { ...g, studentsCount: g.studentsCount + 1 } : g) }}
            />

            <UploadDialog
                open={uploadOpen}
                onOpenChange={setUploadOpen}
                groupId={groupId}
                onSuccess={fetchParticipants}
            />

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Ishtirokchini chiqarish</AlertDialogTitle>
                        <AlertDialogDescription>
                            <span className="font-semibold">{deleteP?.full_name_lat}</span> ni
                            guruhdan chiqarmoqchimisiz? Ma'lumotlar o'chirilamydi, faqat guruhdan olib tashlanadi.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteLoading}>Bekor qilish</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete} disabled={deleteLoading}
                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                        >
                            {deleteLoading
                                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Chiqarilmoqda...</>
                                : "Chiqarish"
                            }
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
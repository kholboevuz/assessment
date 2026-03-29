/* eslint-disable react/no-unescaped-entities */
"use client"

import { useState, useEffect, useCallback } from "react"
import {
    Dialog, DialogContent, DialogDescription,
    DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    Plus, MoreVertical, Pencil, Trash2, Search,
    ListChecks, BookOpenCheck, BrainCircuit,
    ChevronRight, ChevronLeft, FileQuestion,
    Loader2, RefreshCw,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"
import Link from "next/link"

// ── Types ─────────────────────────────────────────────────────────────────────

type TestType = "oddiy" | "keysli" | "keysli-vaziyat"

interface TestBank {
    _id: string
    question_name: string
    question_description: string
    question_count: number
    question_type: TestType
    is_active: boolean
    createdAt: string
}

interface Pagination {
    total: number
    page: number
    limit: number
    totalPages: number
}

interface ApiResponse {
    success: boolean
    data: TestBank[]
    pagination: Pagination
}

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 12

const TYPE_CONFIG: Record<TestType, {
    label: string
    icon: React.ElementType
    badgeClass: string
    iconClass: string
    bgClass: string
}> = {
    oddiy: {
        label: "Oddiy test",
        icon: ListChecks,
        badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
        iconClass: "text-blue-500",
        bgClass: "bg-blue-500/10",
    },
    keysli: {
        label: "Keysli test",
        icon: BookOpenCheck,
        badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        iconClass: "text-amber-500",
        bgClass: "bg-amber-500/10",
    },
    "keysli-vaziyat": {
        label: "Keysli / Vaziyat",
        icon: BrainCircuit,
        badgeClass: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
        iconClass: "text-violet-500",
        bgClass: "bg-violet-500/10",
    },
}

const TYPE_FILTERS: { value: "all" | TestType; label: string }[] = [
    { value: "all", label: "Barchasi" },
    { value: "oddiy", label: "Oddiy test" },
    { value: "keysli", label: "Keysli test" },
    { value: "keysli-vaziyat", label: "Keysli / Vaziyat" },
]

const EMPTY_FORM = { name: "", description: "" }

// ── Hook: useQuestionBanks ────────────────────────────────────────────────────

function useQuestionBanks(params: {
    search: string
    type: "all" | TestType
    page: number
}) {
    const [banks, setBanks] = useState<TestBank[]>([])
    const [pagination, setPagination] = useState<Pagination | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const fetch = useCallback(async () => {
        setLoading(true)
        setError(false)
        try {
            const query = new URLSearchParams({
                page: String(params.page),
                limit: String(PAGE_LIMIT),
            })
            if (params.search) query.set("search", params.search)
            if (params.type !== "all") query.set("type", params.type)

            const res = await axiosClient.get<ApiResponse>(
                `/api/question-blanks?${query.toString()}`
            )
            setBanks(res.data.data)
            setPagination(res.data.pagination)
        } catch {
            setError(true)
            toast.error("Ma'lumotlarni yuklashda xato yuz berdi")
        } finally {
            setLoading(false)
        }
    }, [params.search, params.type, params.page])

    useEffect(() => { fetch() }, [fetch])

    return { banks, setBanks, pagination, loading, error, refetch: fetch }
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function CardSkeleton() {
    return (
        <div className="rounded-xl border bg-card p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <Skeleton className="h-8 w-8 rounded-md" />
            </div>
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-4 w-3/4 rounded" />
            <Skeleton className="h-3 w-full rounded" />
            <Skeleton className="h-3 w-2/3 rounded" />
            <div className="flex items-center justify-between mt-2">
                <Skeleton className="h-3 w-20 rounded" />
                <Skeleton className="h-7 w-16 rounded" />
            </div>
        </div>
    )
}

// ── Add Dialog ────────────────────────────────────────────────────────────────

interface AddDialogProps {
    type: TestType
    open: boolean
    onOpenChange: (v: boolean) => void
    onSuccess: () => void
}

function AddDialog({ type, open, onOpenChange, onSuccess }: AddDialogProps) {
    const [form, setForm] = useState(EMPTY_FORM)
    const [saving, setSaving] = useState(false)
    const cfg = TYPE_CONFIG[type]
    const Icon = cfg.icon

    const reset = () => setForm(EMPTY_FORM)

    const handleSave = async () => {
        if (!form.name.trim()) return
        setSaving(true)
        try {
            await axiosClient.post("/api/question-blanks", {
                question_name: form.name.trim(),
                question_description: form.description.trim(),
                question_type: type,
            })
            toast.success("Test banki muvaffaqiyatli yaratildi")
            reset()
            onOpenChange(false)
            onSuccess()
        } catch {
            toast.error("Yaratishda xato yuz berdi")
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
            <DialogContent className="sm:max-w-[460px]">
                <DialogHeader>
                    <div className="flex items-center gap-2.5 mb-1">
                        <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", cfg.bgClass)}>
                            <Icon className={cn("h-4 w-4", cfg.iconClass)} />
                        </div>
                        <DialogTitle>Yangi {cfg.label} qo'shish</DialogTitle>
                    </div>
                    <DialogDescription>
                        Test banki nomi va tavsifini kiriting. Savollarni keyin qo'shishingiz mumkin.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-2">
                    <div className="grid gap-1.5">
                        <Label htmlFor="tname">
                            Test nomi <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="tname"
                            placeholder="masalan: AI Asoslari — 1-modul"
                            value={form.name}
                            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                            disabled={saving}
                        />
                    </div>
                    <div className="grid gap-1.5">
                        <Label htmlFor="tdesc">Tavsif</Label>
                        <Textarea
                            id="tdesc"
                            placeholder="Test haqida qisqacha ma'lumot..."
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            disabled={saving}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                        Bekor qilish
                    </Button>
                    <Button onClick={handleSave} disabled={!form.name.trim() || saving}>
                        {saving
                            ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Yaratilmoqda...</>
                            : "Yaratish"
                        }
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// ── Edit Dialog ───────────────────────────────────────────────────────────────

interface EditDialogProps {
    bank: TestBank | null
    open: boolean
    onOpenChange: (v: boolean) => void
    onSuccess: () => void
}

function EditDialog({ bank, open, onOpenChange, onSuccess }: EditDialogProps) {
    const [form, setForm] = useState(EMPTY_FORM)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        if (open && bank) {
            setForm({
                name: bank.question_name,
                description: bank.question_description ?? "",
            })
        }
    }, [open, bank])

    const handleSave = async () => {
        if (!bank || !form.name.trim()) return
        setSaving(true)
        try {
            await axiosClient.put(`/api/question-blanks/${bank._id}`, {
                question_name: form.name.trim(),
                question_description: form.description.trim(),
            })
            toast.success("Test banki yangilandi")
            onOpenChange(false)
            onSuccess()
        } catch {
            toast.error("Yangilashda xato yuz berdi")
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[460px]">
                <DialogHeader>
                    <DialogTitle>Test bankini tahrirlash</DialogTitle>
                    <DialogDescription>Nomi va tavsifini yangilang</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-2">
                    <div className="grid gap-1.5">
                        <Label>Test nomi <span className="text-destructive">*</span></Label>
                        <Input
                            value={form.name}
                            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                            disabled={saving}
                        />
                    </div>
                    <div className="grid gap-1.5">
                        <Label>Tavsif</Label>
                        <Textarea
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            disabled={saving}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                        Bekor qilish
                    </Button>
                    <Button onClick={handleSave} disabled={!form.name.trim() || saving}>
                        {saving
                            ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saqlanmoqda...</>
                            : "Saqlash"
                        }
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// ── Bank Card ─────────────────────────────────────────────────────────────────

interface BankCardProps {
    bank: TestBank
    onEdit: (b: TestBank) => void
    onDelete: (b: TestBank) => void
}

function BankCard({ bank, onEdit, onDelete }: BankCardProps) {
    const cfg = TYPE_CONFIG[bank.question_type]
    const Icon = cfg.icon

    return (
        <div className="group relative flex flex-col rounded-xl border bg-card p-5 hover:border-primary/40 hover:shadow-sm transition-all duration-200">
            <div className="flex items-start justify-between gap-2 mb-3">
                <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", cfg.bgClass)}>
                    <Icon className={cn("h-5 w-5", cfg.iconClass)} />
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <MoreVertical className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(bank)} className="gap-2">
                            <Pencil className="h-3.5 w-3.5" /> Tahrirlash
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onClick={() => onDelete(bank)}
                            className="gap-2 text-destructive focus:text-destructive"
                        >
                            <Trash2 className="h-3.5 w-3.5" /> O'chirish
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <Badge variant="outline" className={cn("w-fit text-[10px] font-semibold px-2 py-0.5 mb-2", cfg.badgeClass)}>
                {cfg.label}
            </Badge>

            <h3 className="font-semibold text-sm leading-snug mb-1 line-clamp-2">
                {bank.question_name}
            </h3>
            <p className="text-xs text-muted-foreground line-clamp-2 flex-1 mb-4">
                {bank.question_description || "Tavsif kiritilmagan"}
            </p>

            <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <FileQuestion className="h-3.5 w-3.5" />
                    <span>{bank.question_count} ta savol</span>
                </div>
                <Link href={`/dashboard/admin/questions/${bank.question_type}/${bank._id}`}>
                    <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs px-2 text-muted-foreground hover:text-foreground">
                        Ochish <ChevronRight className="h-3 w-3" />
                    </Button>
                </Link>
            </div>
        </div>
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

    // Smart page numbers: 1 ... 4 5 6 ... 10
    const getPages = () => {
        const pages: (number | "...")[] = []
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) {
                pages.push(i)
            } else if (pages[pages.length - 1] !== "...") {
                pages.push("...")
            }
        }
        return pages
    }

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <p className="text-xs text-muted-foreground">
                {total} ta natijadan <span className="font-medium">{from}–{to}</span> ko'rsatilmoqda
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
                        <span key={`ellipsis-${i}`} className="px-1 text-xs text-muted-foreground select-none">
                            ...
                        </span>
                    ) : (
                        <Button
                            key={p}
                            variant={p === page ? "default" : "outline"}
                            size="icon"
                            className="h-8 w-8 text-xs"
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

export default function QuestionsPage() {
    const [search, setSearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [activeFilter, setActiveFilter] = useState<"all" | TestType>("all")
    const [page, setPage] = useState(1)

    // Debounce — 400ms
    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search)
            setPage(1)
        }, 400)
        return () => clearTimeout(t)
    }, [search])

    const handleFilter = (f: "all" | TestType) => {
        setActiveFilter(f)
        setPage(1)
    }

    const { banks, pagination, loading, error, refetch } = useQuestionBanks({
        search: debouncedSearch,
        type: activeFilter,
        page,
    })

    // Add
    const [addType, setAddType] = useState<TestType>("oddiy")
    const [addOpen, setAddOpen] = useState(false)

    // Edit
    const [editBank, setEditBank] = useState<TestBank | null>(null)
    const [editOpen, setEditOpen] = useState(false)

    // Delete
    const [deleteBank, setDeleteBank] = useState<TestBank | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [deleteLoading, setDeleteLoading] = useState(false)

    const handleDelete = async () => {
        if (!deleteBank) return
        setDeleteLoading(true)
        try {
            await axiosClient.delete(`/api/question-blanks/${deleteBank._id}`)
            toast.success(`"${deleteBank.question_name}" o'chirildi`)
            setDeleteOpen(false)
            setDeleteBank(null)
            if (banks.length === 1 && page > 1) setPage((p) => p - 1)
            else refetch()
        } catch {
            toast.error("O'chirishda xato yuz berdi")
        } finally {
            setDeleteLoading(false)
        }
    }

    // Counts from current page data
    const counts = {
        oddiy: banks.filter((b) => b.question_type === "oddiy").length,
        keysli: banks.filter((b) => b.question_type === "keysli").length,
        "keysli-vaziyat": banks.filter((b) => b.question_type === "keysli-vaziyat").length,
    }

    return (
        <div className="flex flex-col gap-6">
            {/* ── Header ── */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Savollar banki</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Test turini tanlang va savollar to'plamini yarating
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {(["oddiy", "keysli", "keysli-vaziyat"] as TestType[]).map((t) => {
                        const cfg = TYPE_CONFIG[t]
                        const Icon = cfg.icon
                        return (
                            <Button
                                key={t} variant="outline" size="sm" className="gap-1.5"
                                onClick={() => { setAddType(t); setAddOpen(true) }}
                            >
                                <Icon className={cn("h-3.5 w-3.5", cfg.iconClass)} />
                                <Plus className="h-3 w-3" />
                                {cfg.label}
                            </Button>
                        )
                    })}
                </div>
            </div>

            {/* ── Summary cards ── */}
            <div className="grid gap-3 grid-cols-3">
                {(["oddiy", "keysli", "keysli-vaziyat"] as TestType[]).map((t) => {
                    const cfg = TYPE_CONFIG[t]
                    const Icon = cfg.icon
                    return (
                        <button
                            key={t}
                            onClick={() => handleFilter(activeFilter === t ? "all" : t)}
                            className={cn(
                                "rounded-xl border bg-card p-4 flex items-center gap-3 text-left transition-all",
                                "hover:border-primary/40 hover:shadow-sm",
                                activeFilter === t && "border-primary bg-primary/5"
                            )}
                        >
                            <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", cfg.bgClass)}>
                                <Icon className={cn("h-4 w-4", cfg.iconClass)} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-muted-foreground truncate">{cfg.label}</p>
                                {loading
                                    ? <Skeleton className="h-6 w-8 mt-0.5" />
                                    : <p className="text-xl font-bold">{counts[t]}</p>
                                }
                            </div>
                        </button>
                    )
                })}
            </div>

            {/* ── Toolbar ── */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Test qidirish..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 w-full sm:w-[240px] pl-8 text-sm"
                        />
                    </div>
                    <Button
                        variant="ghost" size="icon" className="h-8 w-8 shrink-0"
                        onClick={refetch} disabled={loading} title="Yangilash"
                    >
                        <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                    </Button>
                </div>

                <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-1">
                    {TYPE_FILTERS.map((f) => (
                        <button
                            key={f.value}
                            onClick={() => handleFilter(f.value)}
                            className={cn(
                                "rounded-md px-3 py-1 text-xs font-medium transition-all",
                                activeFilter === f.value
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Error ── */}
            {error && !loading && (
                <div className="flex flex-col items-center justify-center rounded-xl border bg-card py-12 gap-3 text-center">
                    <p className="font-semibold text-destructive">Xato yuz berdi</p>
                    <p className="text-sm text-muted-foreground">Ma'lumotlarni yuklashda muammo bo'ldi</p>
                    <Button variant="outline" size="sm" onClick={refetch} className="gap-2">
                        <RefreshCw className="h-3.5 w-3.5" /> Qayta urinish
                    </Button>
                </div>
            )}

            {/* ── Content ── */}
            {!error && (
                <>
                    {loading ? (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {Array.from({ length: PAGE_LIMIT }).map((_, i) => <CardSkeleton key={i} />)}
                        </div>
                    ) : banks.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border bg-card py-16 text-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                                <FileQuestion className="h-6 w-6 text-muted-foreground" />
                            </div>
                            <div>
                                <p className="font-semibold">Test topilmadi</p>
                                <p className="text-sm text-muted-foreground mt-0.5">
                                    Qidiruv yoki filtrni o'zgartiring
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {banks.map((bank) => (
                                <BankCard
                                    key={bank._id}
                                    bank={bank}
                                    onEdit={(b) => { setEditBank(b); setEditOpen(true) }}
                                    onDelete={(b) => { setDeleteBank(b); setDeleteOpen(true) }}
                                />
                            ))}
                        </div>
                    )}

                    {pagination && pagination.totalPages > 1 && !loading && (
                        <PaginationBar pagination={pagination} onPageChange={setPage} />
                    )}
                </>
            )}

            {/* ── Dialogs ── */}
            <AddDialog
                type={addType}
                open={addOpen}
                onOpenChange={setAddOpen}
                onSuccess={() => { setPage(1); refetch() }}
            />

            <EditDialog
                bank={editBank}
                open={editOpen}
                onOpenChange={setEditOpen}
                onSuccess={refetch}
            />

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Test bankini o'chirish</AlertDialogTitle>
                        <AlertDialogDescription>
                            <span className="font-semibold">{deleteBank?.question_name}</span> test bankini
                            o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.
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
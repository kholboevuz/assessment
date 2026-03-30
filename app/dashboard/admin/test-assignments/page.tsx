/* eslint-disable react/no-unescaped-entities */
"use client"

import { useState, useEffect, useCallback } from "react"
import {
    Table, TableBody, TableCell, TableHead,
    TableHeader, TableRow,
} from "@/components/ui/table"
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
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
import { Checkbox } from "@/components/ui/checkbox"
import {
    Select, SelectContent, SelectItem,
    SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
    Plus, Trash2, Search, RefreshCw, Loader2,
    ChevronLeft, ChevronRight, ClipboardList,
    Clock, CalendarRange, Users, BookOpenCheck,
    BrainCircuit, ListChecks, Check, AlertCircle,
    ChevronRight as ArrowRight,
    Eye,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"
import Link from "next/link"


// ── Types ─────────────────────────────────────────────────────────────────────

type TestType = "oddiy" | "keysli" | "keysli-vaziyat"
type AssignmentStatus = "Kutilmoqda" | "Faol" | "Yakunlandi" | "Bekor qilingan"

interface TestBlank {
    _id: string
    question_name: string
    question_type: TestType
    question_count: number
    is_active: boolean
}

interface AssignedTest {
    question_blank_id: string
    test_type: TestType
    test_name: string
    duration_minutes: number
}

interface Assignment {
    _id: string
    name: string
    group_id: { _id: string; name: string; subject: string } | string
    start_datetime: string
    end_datetime: string
    tests: AssignedTest[]
    status: AssignmentStatus
    createdAt: string
}

interface Group { _id: string; name: string }
interface Pagination { total: number; page: number; limit: number; totalPages: number }
interface Stats { total: number; kutilmoqda: number; faol: number; yakunlandi: number }

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 15

const TYPE_CFG: Record<TestType, { label: string; icon: React.ElementType; color: string; bg: string; badge: string }> = {
    "oddiy": { label: "Oddiy test", icon: ListChecks, color: "text-blue-600", bg: "bg-blue-500/10", badge: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
    "keysli": { label: "Keysli test", icon: BookOpenCheck, color: "text-amber-600", bg: "bg-amber-500/10", badge: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
    "keysli-vaziyat": { label: "Keysli/Vaziyat", icon: BrainCircuit, color: "text-violet-600", bg: "bg-violet-500/10", badge: "bg-violet-500/10 text-violet-600 border-violet-500/20" },
}

const STATUS_CFG: Record<AssignmentStatus, { variant: "default" | "outline" | "secondary" | "destructive"; dot: string }> = {
    "Kutilmoqda": { variant: "outline", dot: "bg-amber-400" },
    "Faol": { variant: "default", dot: "bg-emerald-400" },
    "Yakunlandi": { variant: "secondary", dot: "bg-slate-400" },
    "Bekor qilingan": { variant: "destructive", dot: "bg-red-400" },
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDT(iso: string) {
    const d = new Date(iso)
    return d.toLocaleString("uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

function groupNameOf(g: Assignment["group_id"]) {
    return g && typeof g === "object" ? g.name : "—"
}

function toLocalDateTimeInput(iso?: string) {
    if (!iso) return ""
    const d = new Date(iso)
    // "YYYY-MM-DDThh:mm"
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

// ── StatusBadge ───────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: AssignmentStatus }) {
    const cfg = STATUS_CFG[status]
    return (
        <Badge variant={cfg.variant} className="gap-1.5 text-[11px]">
            <span className={cn("inline-block w-1.5 h-1.5 rounded-full shrink-0", cfg.dot)} />
            {status}
        </Badge>
    )
}

// ── Step indicator ────────────────────────────────────────────────────────────

function StepBar({ step }: { step: 1 | 2 | 3 }) {
    const steps = [
        { n: 1, label: "Asosiy ma'lumotlar" },
        { n: 2, label: "Testlarni tanlash" },
        { n: 3, label: "Tasdiqlash" },
    ]
    return (
        <div className="flex items-center gap-0 mb-6">
            {steps.map((s, i) => (
                <div key={s.n} className="flex items-center flex-1 last:flex-none">
                    <div className="flex flex-col items-center gap-1">
                        <div className={cn(
                            "flex h-7 w-7 rounded-full items-center justify-center text-xs font-bold transition-colors",
                            step > s.n ? "bg-primary text-primary-foreground"
                                : step === s.n ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                                    : "bg-muted text-muted-foreground"
                        )}>
                            {step > s.n ? <Check className="h-3.5 w-3.5" /> : s.n}
                        </div>
                        <span className={cn(
                            "text-[10px] font-medium whitespace-nowrap",
                            step === s.n ? "text-primary" : "text-muted-foreground"
                        )}>
                            {s.label}
                        </span>
                    </div>
                    {i < steps.length - 1 && (
                        <div className={cn("h-px flex-1 mx-2 mb-4 transition-colors", step > s.n ? "bg-primary" : "bg-border")} />
                    )}
                </div>
            ))}
        </div>
    )
}

// ── Step 1 ────────────────────────────────────────────────────────────────────

interface Step1Data {
    name: string
    group_id: string
    start_datetime: string
    end_datetime: string
}

function Step1({
    data, onChange, groups,
}: {
    data: Step1Data
    onChange: (d: Partial<Step1Data>) => void
    groups: Group[]
}) {
    return (
        <div className="grid gap-4">
            <div className="grid gap-1.5">
                <Label htmlFor="aname">
                    Sessiya nomi <span className="text-destructive">*</span>
                </Label>
                <Input
                    id="aname"
                    placeholder="masalan: AI-2024-A uchun test sessiyasi"
                    value={data.name}
                    onChange={(e) => onChange({ name: e.target.value })}
                />
            </div>

            <div className="grid gap-1.5">
                <Label htmlFor="agroup">
                    Guruh <span className="text-destructive">*</span>
                </Label>
                <Select value={data.group_id} onValueChange={(v) => onChange({ group_id: v })}>
                    <SelectTrigger id="agroup" className="w-full">
                        <SelectValue placeholder="Guruhni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                        {groups.map((g) => (
                            <SelectItem key={g._id} value={g._id}>{g.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                    <Label htmlFor="astart">
                        Boshlanish <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id="astart"
                        type="datetime-local"
                        value={data.start_datetime}
                        onChange={(e) => onChange({ start_datetime: e.target.value })}
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label htmlFor="aend">
                        Tugash <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id="aend"
                        type="datetime-local"
                        value={data.end_datetime}
                        min={data.start_datetime}
                        onChange={(e) => onChange({ end_datetime: e.target.value })}
                    />
                </div>
            </div>

            {data.start_datetime && data.end_datetime && new Date(data.end_datetime) <= new Date(data.start_datetime) && (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    Tugash vaqti boshlanishdan keyin bo'lishi kerak
                </p>
            )}
        </div>
    )
}

// ── Step 2 ────────────────────────────────────────────────────────────────────

interface SelectedTest {
    question_blank_id: string
    test_type: TestType
    test_name: string
    duration_minutes: number
}

function Step2({
    banks, selected, onToggle, onDuration,
}: {
    banks: TestBlank[]
    selected: SelectedTest[]
    onToggle: (bank: TestBlank) => void
    onDuration: (id: string, minutes: number) => void
}) {
    const [search, setSearch] = useState("")
    const [typeFilter, setTypeFilter] = useState<"all" | TestType>("all")

    const filtered = banks.filter((b) => {
        const matchSearch = b.question_name.toLowerCase().includes(search.toLowerCase())
        const matchType = typeFilter === "all" || b.question_type === typeFilter
        return matchSearch && matchType
    })

    const isSelected = (id: string) => selected.some((s) => s.question_blank_id === id)

    return (
        <div className="flex flex-col gap-4">
            {/* Toolbar */}
            <div className="flex gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                        placeholder="Test qidirish..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-8 pl-8 text-sm"
                    />
                </div>
                {/* Type filter */}
                <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-1">
                    {([
                        { value: "all", label: "Barchasi" },
                        { value: "oddiy", label: "Oddiy" },
                        { value: "keysli", label: "Keysli" },
                        { value: "keysli-vaziyat", label: "Vaziyat" },
                    ] as { value: "all" | TestType; label: string }[]).map((f) => (
                        <button
                            key={f.value}
                            onClick={() => setTypeFilter(f.value)}
                            className={cn(
                                "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap",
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

            {/* Banks list */}
            <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto pr-1">
                {filtered.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground py-8">Testlar topilmadi</p>
                ) : (
                    filtered.map((bank) => {
                        const cfg = TYPE_CFG[bank.question_type]
                        const Icon = cfg.icon
                        const sel = isSelected(bank._id)
                        const selItem = selected.find((s) => s.question_blank_id === bank._id)

                        return (
                            <div
                                key={bank._id}
                                className={cn(
                                    "rounded-lg border p-3 transition-all cursor-pointer",
                                    sel ? "border-primary bg-primary/5" : "hover:border-muted-foreground/30 hover:bg-muted/30"
                                )}
                                onClick={() => onToggle(bank)}
                            >
                                <div className="flex items-start gap-3">
                                    <Checkbox
                                        checked={sel}
                                        onCheckedChange={() => onToggle(bank)}
                                        onClick={(e) => e.stopPropagation()}
                                        className="mt-0.5 shrink-0"
                                    />
                                    <div className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md", cfg.bg)}>
                                        <Icon className={cn("h-3.5 w-3.5", cfg.color)} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium leading-snug truncate">{bank.question_name}</p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", cfg.badge)}>
                                                {cfg.label}
                                            </Badge>
                                            <span className="text-[11px] text-muted-foreground">
                                                {bank.question_count} ta savol
                                            </span>
                                        </div>
                                    </div>
                                    {/* Vaqt input — faqat tanlangan bo'lsa */}
                                    {sel && (
                                        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                            <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                            <Input
                                                type="number"
                                                min={1}
                                                max={480}
                                                placeholder="daqiqa"
                                                value={selItem?.duration_minutes ?? ""}
                                                onChange={(e) => onDuration(bank._id, Number(e.target.value))}
                                                className="h-7 w-20 text-xs text-center"
                                            />
                                            <span className="text-[11px] text-muted-foreground">daq.</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })
                )}
            </div>

            {/* Selected summary */}
            {selected.length > 0 && (
                <div className="rounded-lg bg-muted/50 px-3 py-2.5 flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="text-sm font-medium">
                        {selected.length} ta test tanlandi
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto">
                        Jami: {selected.reduce((s, t) => s + (t.duration_minutes || 0), 0)} daqiqa
                    </span>
                </div>
            )}
        </div>
    )
}

// ── Step 3 — Confirm ──────────────────────────────────────────────────────────

function Step3({
    step1, selected, groups,
}: {
    step1: Step1Data
    selected: SelectedTest[]
    groups: Group[]
}) {
    const group = groups.find((g) => g._id === step1.group_id)
    const totalMin = selected.reduce((s, t) => s + (t.duration_minutes || 0), 0)

    return (
        <div className="flex flex-col gap-4">
            {/* Ma'lumotlar */}
            <div className="rounded-lg border bg-muted/30 divide-y">
                {[
                    { label: "Sessiya nomi", value: step1.name },
                    { label: "Guruh", value: group?.name ?? "—" },
                    { label: "Boshlanish", value: step1.start_datetime ? fmtDT(new Date(step1.start_datetime).toISOString()) : "—" },
                    { label: "Tugash", value: step1.end_datetime ? fmtDT(new Date(step1.end_datetime).toISOString()) : "—" },
                ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between px-4 py-2.5">
                        <span className="text-xs text-muted-foreground">{row.label}</span>
                        <span className="text-sm font-medium">{row.value}</span>
                    </div>
                ))}
            </div>

            {/* Testlar */}
            <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                    Tanlangan testlar ({selected.length} ta)
                </p>
                <div className="flex flex-col gap-2">
                    {selected.map((t) => {
                        const cfg = TYPE_CFG[t.test_type]
                        const Icon = cfg.icon
                        return (
                            <div key={t.question_blank_id} className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                                <div className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md", cfg.bg)}>
                                    <Icon className={cn("h-3.5 w-3.5", cfg.color)} />
                                </div>
                                <p className="text-sm font-medium flex-1 min-w-0 truncate">{t.test_name}</p>
                                <div className="flex items-center gap-1.5 shrink-0 text-xs text-muted-foreground">
                                    <Clock className="h-3.5 w-3.5" />
                                    <span className="font-semibold text-foreground">{t.duration_minutes}</span> daq.
                                </div>
                            </div>
                        )
                    })}
                </div>
                <p className="text-xs text-muted-foreground mt-2 text-right">
                    Jami ishlash vaqti: <span className="font-semibold text-foreground">{totalMin} daqiqa</span>
                </p>
            </div>
        </div>
    )
}

// ── Create Dialog ─────────────────────────────────────────────────────────────

interface CreateDialogProps {
    open: boolean
    onOpenChange: (v: boolean) => void
    groups: Group[]
    banks: TestBlank[]
    onSuccess: () => void
}

const EMPTY_STEP1: Step1Data = { name: "", group_id: "", start_datetime: "", end_datetime: "" }

function CreateDialog({ open, onOpenChange, groups, banks, onSuccess }: CreateDialogProps) {
    const [step, setStep] = useState<1 | 2 | 3>(1)
    const [step1, setStep1] = useState<Step1Data>(EMPTY_STEP1)
    const [selected, setSelected] = useState<SelectedTest[]>([])
    const [saving, setSaving] = useState(false)

    const reset = () => { setStep(1); setStep1(EMPTY_STEP1); setSelected([]) }

    // Step 1 valid?
    const step1Valid = !!(
        step1.name.trim() &&
        step1.group_id &&
        step1.start_datetime &&
        step1.end_datetime &&
        new Date(step1.end_datetime) > new Date(step1.start_datetime)
    )

    // Step 2 valid?
    const step2Valid = selected.length > 0 && selected.every((s) => s.duration_minutes > 0)

    // Toggle test
    const handleToggle = (bank: TestBlank) => {
        setSelected((prev) => {
            const exists = prev.find((s) => s.question_blank_id === bank._id)
            if (exists) return prev.filter((s) => s.question_blank_id !== bank._id)
            return [...prev, {
                question_blank_id: bank._id,
                test_type: bank.question_type,
                test_name: bank.question_name,
                duration_minutes: 60,
            }]
        })
    }

    // Duration change
    const handleDuration = (id: string, minutes: number) => {
        setSelected((prev) => prev.map((s) =>
            s.question_blank_id === id ? { ...s, duration_minutes: minutes } : s
        ))
    }

    // Save
    const handleSave = async () => {
        setSaving(true)
        try {
            await axiosClient.post("/api/test-assignments", {
                name: step1.name.trim(),
                group_id: step1.group_id,
                start_datetime: new Date(step1.start_datetime).toISOString(),
                end_datetime: new Date(step1.end_datetime).toISOString(),
                tests: selected,
            })
            toast.success("Test biriktirildi!")
            reset()
            onOpenChange(false)
            onSuccess()
        } catch (err: unknown) {
            toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Saqlashda xato")
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
            <DialogContent className="sm:max-w-[580px] max-h-[90vh] flex flex-col">
                <DialogHeader className="shrink-0">
                    <DialogTitle>Test biriktirish</DialogTitle>
                    <DialogDescription>
                        Guruhga test sessiyas yaratish va testlarni biriktiring
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto px-1">
                    <StepBar step={step} />

                    {step === 1 && (
                        <Step1 data={step1} onChange={(d) => setStep1((p) => ({ ...p, ...d }))} groups={groups} />
                    )}
                    {step === 2 && (
                        <Step2 banks={banks} selected={selected} onToggle={handleToggle} onDuration={handleDuration} />
                    )}
                    {step === 3 && (
                        <Step3 step1={step1} selected={selected} groups={groups} />
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t shrink-0">
                    <Button
                        variant="outline"
                        onClick={() => step === 1 ? onOpenChange(false) : setStep((s) => (s - 1) as 1 | 2 | 3)}
                        disabled={saving}
                    >
                        {step === 1 ? "Bekor qilish" : <><ChevronLeft className="h-4 w-4 mr-1" />Orqaga</>}
                    </Button>

                    {step < 3 ? (
                        <Button
                            onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                            disabled={step === 1 ? !step1Valid : !step2Valid}
                        >
                            Keyingi <ArrowRight className="h-4 w-4 ml-1" />
                        </Button>
                    ) : (
                        <Button onClick={handleSave} disabled={saving}>
                            {saving
                                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saqlanmoqda...</>
                                : <><Check className="h-4 w-4 mr-2" />Saqlash</>
                            }
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

// ── Skeleton row ──────────────────────────────────────────────────────────────

function RowSkeleton() {
    return (
        <TableRow>
            <TableCell className="pl-6"><Skeleton className="h-4 w-36" /></TableCell>
            <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
            <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
            <TableCell className="hidden xl:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
            <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
            <TableCell className="pr-6"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
        </TableRow>
    )
}

// ── Pagination ────────────────────────────────────────────────────────────────

function PaginationBar({ pagination, onPageChange }: { pagination: Pagination; onPageChange: (p: number) => void }) {
    const { page, totalPages, total, limit } = pagination
    const from = (page - 1) * limit + 1
    const to = Math.min(page * limit, total)
    const pages: (number | "...")[] = []
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i)
        else if (pages[pages.length - 1] !== "...") pages.push("...")
    }
    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t">
            <p className="text-xs text-muted-foreground">
                {total} tadan <span className="font-medium">{from}–{to}</span>
            </p>
            <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                {pages.map((p, i) =>
                    p === "..." ? <span key={`e${i}`} className="px-1 text-xs text-muted-foreground">...</span> : (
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

export default function TestAssignmentsPage() {
    const [list, setList] = useState<Assignment[]>([])
    const [pagination, setPagination] = useState<Pagination | null>(null)
    const [stats, setStats] = useState<Stats>({ total: 0, kutilmoqda: 0, faol: 0, yakunlandi: 0 })
    const [groups, setGroups] = useState<Group[]>([])
    const [banks, setBanks] = useState<TestBlank[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)
    const [banksLoaded, setBanksLoaded] = useState(false)

    const [search, setSearch] = useState("")
    const [debSearch, setDebSearch] = useState("")
    const [groupF, setGroupF] = useState("all")
    const [statusF, setStatusF] = useState("all")
    const [page, setPage] = useState(1)

    const [createOpen, setCreateOpen] = useState(false)
    const [deleteA, setDeleteA] = useState<Assignment | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [delLoading, setDelLoading] = useState(false)

    // Debounce
    useEffect(() => {
        const t = setTimeout(() => { setDebSearch(search); setPage(1) }, 400)
        return () => clearTimeout(t)
    }, [search])

    // Fetch assignments
    const fetchList = useCallback(async () => {
        setLoading(true); setError(false)
        try {
            const q = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
            if (debSearch) q.set("search", debSearch)
            if (groupF !== "all") q.set("group_id", groupF)
            if (statusF !== "all") q.set("status", statusF)

            const res = await axiosClient.get(`/api/test-assignments?${q}`)
            setList(res.data.data)
            setPagination(res.data.pagination)
            setStats(res.data.stats)
            if (res.data.groups?.length) setGroups(res.data.groups)
        } catch {
            setError(true)
            toast.error("Yuklashda xato")
        } finally { setLoading(false) }
    }, [page, debSearch, groupF, statusF])

    useEffect(() => { fetchList() }, [fetchList])

    // Fetch test banks (bir marta)
    useEffect(() => {
        if (banksLoaded) return
        axiosClient.get("/api/question-blanks?limit=100&is_active=true")
            .then((r) => { setBanks(r.data.data ?? []); setBanksLoaded(true) })
            .catch(() => toast.error("Test banklari yuklanmadi"))
    }, [banksLoaded])

    // Delete
    const handleDelete = async () => {
        if (!deleteA) return
        setDelLoading(true)
        try {
            await axiosClient.delete(`/api/test-assignments/${deleteA._id}`)
            toast.success("Test biriktirilishi bekor qilindi")
            setDeleteOpen(false); setDeleteA(null)
            if (list.length === 1 && page > 1) setPage((p) => p - 1)
            else fetchList()
        } catch { toast.error("Bekor qilishda xato") }
        finally { setDelLoading(false) }
    }

    const statCards = [
        { label: "Jami", value: stats.total, Icon: ClipboardList, bg: "bg-muted", cl: "text-muted-foreground" },
        { label: "Kutilmoqda", value: stats.kutilmoqda, Icon: CalendarRange, bg: "bg-amber-500/10", cl: "text-amber-600" },
        { label: "Faol", value: stats.faol, Icon: Users, bg: "bg-emerald-500/10", cl: "text-emerald-600" },
        { label: "Yakunlandi", value: stats.yakunlandi, Icon: Check, bg: "bg-muted", cl: "text-muted-foreground" },
    ]

    return (
        <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Test biriktirish</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Guruhlarga test sessiyalarini yarating va boshqaring
                    </p>
                </div>
                <Button
                    className="gap-2 self-start sm:self-auto"
                    onClick={() => { if (!banksLoaded) setBanksLoaded(false); setCreateOpen(true) }}
                >
                    <Plus className="h-4 w-4" /> Test biriktirish
                </Button>
            </div>

            {/* Stats */}
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
                {statCards.map(({ label, value, Icon, bg, cl }) => (
                    <div key={label} className="rounded-lg border bg-card p-4 flex items-center gap-3">
                        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", bg)}>
                            <Icon className={cn("h-4 w-4", cl)} />
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">{label}</p>
                            {loading ? <Skeleton className="h-6 w-8 mt-0.5" /> : <p className="text-xl font-bold">{value}</p>}
                        </div>
                    </div>
                ))}
            </div>

            {/* Table */}
            <div className="rounded-lg border bg-card">
                {/* Toolbar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center p-4 border-b flex-wrap">
                    <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Test sessiyasini qidirish..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 pl-8 text-sm w-full sm:w-[240px]"
                        />
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                        <Select value={groupF} onValueChange={(v) => { setGroupF(v); setPage(1) }}>
                            <SelectTrigger className="h-8 w-[150px] text-sm">
                                <SelectValue placeholder="Guruh" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Barcha guruh</SelectItem>
                                {groups.map((g) => <SelectItem key={g._id} value={g._id}>{g.name}</SelectItem>)}
                            </SelectContent>
                        </Select>

                        <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-1">
                            {(["all", "Kutilmoqda", "Faol", "Yakunlandi"] as const).map((s) => (
                                <button
                                    key={s}
                                    onClick={() => { setStatusF(s); setPage(1) }}
                                    className={cn(
                                        "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap",
                                        statusF === s
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    {s === "all" ? "Barchasi" : s}
                                </button>
                            ))}
                        </div>

                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchList} disabled={loading}>
                            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                        </Button>
                    </div>
                </div>

                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-6 font-semibold">Sessiya nomi</TableHead>
                            <TableHead className="hidden sm:table-cell font-semibold">Guruh</TableHead>
                            <TableHead className="hidden md:table-cell font-semibold">
                                <div className="flex items-center gap-1.5"><CalendarRange className="h-3.5 w-3.5" />Boshlanish</div>
                            </TableHead>
                            <TableHead className="hidden lg:table-cell font-semibold">Tugash</TableHead>
                            <TableHead className="hidden xl:table-cell font-semibold">Testlar</TableHead>
                            <TableHead className="font-semibold">Holat</TableHead>
                            <TableHead className="pr-6 font-semibold text-right w-16">Amal</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-32 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <p className="text-sm text-muted-foreground">Yuklashda xato</p>
                                        <Button variant="outline" size="sm" onClick={fetchList} className="gap-2">
                                            <RefreshCw className="h-3.5 w-3.5" /> Qayta
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : list.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-32 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                                            <ClipboardList className="h-6 w-6 text-muted-foreground" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-sm">Test sessiyalari yo'q</p>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                "Test biriktirish" tugmasini bosing
                                            </p>
                                        </div>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            list.map((a) => (
                                <TableRow key={a._id} className="group/row hover:bg-muted/40">
                                    <TableCell className="pl-6">
                                        <div>
                                            <p className="font-semibold text-sm">{a.name}</p>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                {a.tests.length} ta test
                                            </p>
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden sm:table-cell">
                                        <Badge variant="outline" className="text-[11px] font-mono">
                                            {groupNameOf(a.group_id)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                                        {fmtDT(a.start_datetime)}
                                    </TableCell>
                                    <TableCell className="hidden lg:table-cell text-xs text-muted-foreground tabular-nums">
                                        {fmtDT(a.end_datetime)}
                                    </TableCell>
                                    <TableCell className="hidden xl:table-cell">
                                        <div className="flex flex-wrap gap-1">
                                            {a.tests.map((t, ti) => {
                                                const cfg = TYPE_CFG[t.test_type]
                                                const Icon = cfg.icon
                                                return (
                                                    <div key={ti} title={`${t.test_name} — ${t.duration_minutes} daq.`}
                                                        className={cn("flex items-center gap-1 rounded-md px-1.5 py-0.5 border text-[10px] font-medium", cfg.badge)}>
                                                        <Icon className="h-2.5 w-2.5" />
                                                        {t.duration_minutes}d
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={a.status} />
                                    </TableCell>
                                    <TableCell className="pr-6">
                                        <Button
                                            variant="ghost" size="icon"
                                            className="h-8 w-8 ml-auto opacity-0 group-hover/row:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                                            onClick={() => { setDeleteA(a); setDeleteOpen(true) }}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                        <Link href={`/dashboard/admin/test-assignments/${a._id}`} rel="noopener noreferrer">
                                            <Button
                                                variant="ghost" size="icon"
                                                className="h-8 w-8 ml-auto opacity-0 group-hover/row:opacity-100 transition-opacity"

                                            >
                                                <Eye className="h-3.5 w-3.5" />
                                            </Button>
                                        </Link>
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

            {/* Create dialog */}
            <CreateDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                groups={groups}
                banks={banks}
                onSuccess={fetchList}
            />

            {/* Delete dialog */}
            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Test biriktirilishini bekor qilish</AlertDialogTitle>
                        <AlertDialogDescription>
                            <span className="font-semibold">{deleteA?.name}</span> sessiyasini bekor qilmoqchimisiz?
                            Ishtirokchilar bu testni ko'ra olmaydi.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={delLoading}>Yo'q</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete} disabled={delLoading}
                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                        >
                            {delLoading
                                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Bekor qilinmoqda...</>
                                : "Bekor qilish"
                            }
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
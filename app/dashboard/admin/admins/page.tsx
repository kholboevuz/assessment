/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @next/next/no-img-element */
"use client"

import { useState, useEffect, useCallback } from "react"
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
import {
    DropdownMenu, DropdownMenuContent,
    DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
    Select, SelectContent, SelectItem,
    SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
    Plus, Search, RefreshCw, Loader2,
    ChevronLeft, ChevronRight, Shield,
    ShieldCheck, ShieldAlert, MoreVertical,
    Trash2, UserCog, CreditCard, Calendar,
    AlertCircle,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"


// ── Types ─────────────────────────────────────────────────────────────────────

type AdminRole = "superadmin" | "admin" | "moderator"

interface Admin {
    _id: string
    pinfl: string
    document: string
    birth_date: string
    full_name_lat: string
    full_name_cyr: string
    first_name: string
    last_name: string
    middle_name: string
    sex: number
    role: AdminRole
    is_active: boolean
    last_login?: string
    createdAt: string
}

interface Pagination { total: number; page: number; limit: number; totalPages: number }
interface Stats { total: number; superadmin: number; admin: number; moderator: number }

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 15

const ROLE_CFG: Record<AdminRole, {
    label: string
    icon: React.ElementType
    badge: string
    bg: string
    color: string
}> = {
    superadmin: {
        label: "Super Admin",
        icon: ShieldAlert,
        badge: "bg-red-500/10 text-red-600 border-red-500/20",
        bg: "bg-red-500/10",
        color: "text-red-600",
    },
    admin: {
        label: "Admin",
        icon: ShieldCheck,
        badge: "bg-blue-500/10 text-blue-600 border-blue-500/20",
        bg: "bg-blue-500/10",
        color: "text-blue-600",
    },
    moderator: {
        label: "Moderator",
        icon: Shield,
        badge: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
        bg: "bg-emerald-500/10",
        color: "text-emerald-600",
    },
}

const AVATAR_COLORS = [
    "bg-blue-500/15 text-blue-700",
    "bg-violet-500/15 text-violet-700",
    "bg-emerald-500/15 text-emerald-700",
    "bg-amber-500/15 text-amber-700",
    "bg-rose-500/15 text-rose-700",
]

function initials(name: string) {
    const p = name.trim().split(/\s+/)
    return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase()
}

// ── Add Dialog ────────────────────────────────────────────────────────────────

interface AddDialogProps {
    open: boolean
    onOpenChange: (v: boolean) => void
    onSuccess: () => void
}

function AddDialog({ open, onOpenChange, onSuccess }: AddDialogProps) {
    const [pinfl, setPinfl] = useState("")
    const [document_, setDoc] = useState("")
    const [birthDate, setBirth] = useState("")
    const [role, setRole] = useState<AdminRole>("admin")
    const [loading, setLoading] = useState(false)

    const reset = () => { setPinfl(""); setDoc(""); setBirth(""); setRole("admin") }

    const handleDocChange = (v: string) => {
        const raw = v.toUpperCase().replace(/\s/g, "")
        let result = ""
        for (let i = 0; i < raw.length && result.length < 9; i++) {
            const ch = raw[i]
            if (result.length < 2) { if (/[A-Z]/.test(ch)) result += ch }
            else { if (/[0-9]/.test(ch)) result += ch }
        }
        setDoc(result)
    }

    const isValid = pinfl.length === 14 && document_.length >= 5 && /^\d{4}-\d{2}-\d{2}$/.test(birthDate)

    const handleSave = async () => {
        if (!isValid) return
        setLoading(true)
        try {
            const res = await axiosClient.post("/api/admins", {
                pinfl,
                document: document_,
                birth_date: birthDate,
                role,
            })
            toast.success(`${res.data?.data?.full_name_lat || "Admin"} qo'shildi`)
            reset()
            onOpenChange(false)
            onSuccess()
        } catch (err: unknown) {
            toast.error(
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Qo'shishda xato"
            )
        } finally { setLoading(false) }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
            <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                    <div className="flex items-center gap-2.5 mb-1">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                            <ShieldCheck className="h-4 w-4 text-primary" />
                        </div>
                        <DialogTitle>Yangi admin qo'shish</DialogTitle>
                    </div>
                    <DialogDescription>
                        PINFL va passport seriyasini kiriting. Ma'lumotlar IIP tizimidan avtomatik olinadi.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-1">
                    {/* PINFL */}
                    <div className="grid gap-1.5">
                        <Label htmlFor="apinfl">
                            PINFL <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <Input
                                id="apinfl"
                                placeholder="14 ta raqam"
                                value={pinfl}
                                onChange={(e) => setPinfl(e.target.value.replace(/\D/g, "").slice(0, 14))}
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
                        <Label htmlFor="adoc">
                            Passport seriyasi <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                                id="adoc"
                                placeholder="AC1234567"
                                value={document_.length > 2 ? `${document_.slice(0, 2)} ${document_.slice(2)}` : document_}
                                onChange={(e) => handleDocChange(e.target.value)}
                                disabled={loading}
                                className="font-mono tracking-widest pl-9 uppercase"
                                maxLength={10}
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Masalan: <span className="font-mono">AC 2500222</span> yoki <span className="font-mono">FB 0758017</span>
                        </p>
                    </div>

                    {/* Birth date */}
                    <div className="grid gap-1.5">
                        <Label htmlFor="abirth">
                            Tug'ilgan sana <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                                id="abirth"
                                type="date"
                                value={birthDate}
                                onChange={(e) => setBirth(e.target.value)}
                                disabled={loading}
                                className="pl-9"
                            />
                        </div>
                    </div>

                    {/* Role */}
                    <div className="grid gap-1.5">
                        <Label htmlFor="arole">Rol</Label>
                        <Select value={role} onValueChange={(v) => setRole(v as AdminRole)} disabled={loading}>
                            <SelectTrigger id="arole" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {(Object.entries(ROLE_CFG) as [AdminRole, typeof ROLE_CFG[AdminRole]][]).map(([key, cfg]) => {
                                    const Icon = cfg.icon
                                    return (
                                        <SelectItem key={key} value={key}>
                                            <div className="flex items-center gap-2">
                                                <Icon className={cn("h-3.5 w-3.5", cfg.color)} />
                                                {cfg.label}
                                            </div>
                                        </SelectItem>
                                    )
                                })}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Info box */}
                    <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground flex gap-2">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <div>
                            <p>Admin <span className="font-mono font-semibold">PINFL + passport seriyasi</span> orqali tizimga kiradi.</p>
                            <p className="mt-0.5">Parol talab etilmaydi — biometrik identifikatsiya orqali.</p>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Bekor qilish
                    </Button>
                    <Button onClick={handleSave} disabled={!isValid || loading}>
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

// ── Row Skeleton ──────────────────────────────────────────────────────────────

function RowSkeleton() {
    return (
        <TableRow>
            <TableCell className="pl-6 w-10"><Skeleton className="h-4 w-6" /></TableCell>
            <TableCell>
                <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                    <div className="flex flex-col gap-1.5">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-28" />
                    </div>
                </div>
            </TableCell>
            <TableCell className="hidden sm:table-cell"><Skeleton className="h-3 w-32 font-mono" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-3 w-20" /></TableCell>
            <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
            <TableCell className="hidden xl:table-cell"><Skeleton className="h-3 w-24" /></TableCell>
            <TableCell className="pr-6"><Skeleton className="h-8 w-8 ml-auto rounded" /></TableCell>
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
                {total} ta admindan <span className="font-medium">{from}–{to}</span> ko'rsatilmoqda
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

export default function AdminsPage() {
    const [admins, setAdmins] = useState<Admin[]>([])
    const [pagination, setPagination] = useState<Pagination | null>(null)
    const [stats, setStats] = useState<Stats>({ total: 0, superadmin: 0, admin: 0, moderator: 0 })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const [search, setSearch] = useState("")
    const [debSearch, setDebSearch] = useState("")
    const [roleF, setRoleF] = useState("all")
    const [page, setPage] = useState(1)

    const [addOpen, setAddOpen] = useState(false)
    const [deleteAdmin, setDeleteAdmin] = useState<Admin | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [delLoading, setDelLoading] = useState(false)

    // Role change
    const [roleChangeAdmin, setRoleChangeAdmin] = useState<Admin | null>(null)
    const [roleChangeOpen, setRoleChangeOpen] = useState(false)
    const [newRole, setNewRole] = useState<AdminRole>("admin")
    const [roleLoading, setRoleLoading] = useState(false)

    // Debounce
    useEffect(() => {
        const t = setTimeout(() => { setDebSearch(search); setPage(1) }, 400)
        return () => clearTimeout(t)
    }, [search])

    // Fetch
    const fetchAdmins = useCallback(async () => {
        setLoading(true); setError(false)
        try {
            const q = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
            if (debSearch) q.set("search", debSearch)
            if (roleF !== "all") q.set("role", roleF)

            const res = await axiosClient.get(`/api/admins?${q}`)
            setAdmins(res.data.data)
            setPagination(res.data.pagination)
            setStats(res.data.stats)
        } catch {
            setError(true)
            toast.error("Adminlarni yuklashda xato")
        } finally { setLoading(false) }
    }, [page, debSearch, roleF])

    useEffect(() => { fetchAdmins() }, [fetchAdmins])

    // Delete
    const handleDelete = async () => {
        if (!deleteAdmin) return
        setDelLoading(true)
        try {
            await axiosClient.delete(`/api/admins/${deleteAdmin._id}`)
            toast.success(`${deleteAdmin.full_name_lat || "Admin"} o'chirildi`)
            setDeleteOpen(false); setDeleteAdmin(null)
            if (admins.length === 1 && page > 1) setPage((p) => p - 1)
            else fetchAdmins()
        } catch { toast.error("O'chirishda xato") }
        finally { setDelLoading(false) }
    }

    // Role change
    const handleRoleChange = async () => {
        if (!roleChangeAdmin) return
        setRoleLoading(true)
        try {
            await axiosClient.put(`/api/admins/${roleChangeAdmin._id}`, { role: newRole })
            toast.success("Rol yangilandi")
            setRoleChangeOpen(false); setRoleChangeAdmin(null)
            fetchAdmins()
        } catch { toast.error("Rol o'zgartirishda xato") }
        finally { setRoleLoading(false) }
    }

    // Stat cards
    const statCards = [
        { label: "Jami", value: stats.total, role: "all", icon: Shield, bg: "bg-muted", cl: "text-muted-foreground" },
        { label: "Super Admin", value: stats.superadmin, role: "superadmin", icon: ShieldAlert, bg: "bg-red-500/10", cl: "text-red-600" },
        { label: "Admin", value: stats.admin, role: "admin", icon: ShieldCheck, bg: "bg-blue-500/10", cl: "text-blue-600" },
        { label: "Moderator", value: stats.moderator, role: "moderator", icon: Shield, bg: "bg-emerald-500/10", cl: "text-emerald-600" },
    ]

    return (
        <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Adminlar</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Tizim administratorlarini boshqaring
                    </p>
                </div>
                <Button className="gap-2 self-start sm:self-auto" onClick={() => setAddOpen(true)}>
                    <Plus className="h-4 w-4" /> Admin qo'shish
                </Button>
            </div>

            {/* Stat cards — filter ham */}
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
                {statCards.map(({ label, value, role, icon: Icon, bg, cl }) => (
                    <button
                        key={label}
                        onClick={() => { setRoleF(role); setPage(1) }}
                        className={cn(
                            "rounded-lg border bg-card p-4 flex items-center gap-3 text-left transition-all",
                            "hover:border-primary/30 hover:shadow-sm",
                            roleF === role && "border-primary bg-primary/5"
                        )}
                    >
                        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", bg)}>
                            <Icon className={cn("h-4 w-4", cl)} />
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">{label}</p>
                            {loading
                                ? <Skeleton className="h-6 w-8 mt-0.5" />
                                : <p className="text-xl font-bold">{value}</p>
                            }
                        </div>
                    </button>
                ))}
            </div>

            {/* Table */}
            <div className="rounded-lg border bg-card">
                {/* Toolbar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center p-4 border-b">
                    <div className="relative flex-1">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Ism, PINFL, passport bo'yicha..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 pl-8 text-sm w-full sm:w-[260px]"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        {/* Role filter tabs */}
                        <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-1">
                            {([
                                { value: "all", label: "Barchasi" },
                                { value: "superadmin", label: "Super" },
                                { value: "admin", label: "Admin" },
                                { value: "moderator", label: "Moder." },
                            ] as const).map((f) => (
                                <button
                                    key={f.value}
                                    onClick={() => { setRoleF(f.value); setPage(1) }}
                                    className={cn(
                                        "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap",
                                        roleF === f.value
                                            ? "bg-background text-foreground shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>

                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchAdmins} disabled={loading}>
                            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                        </Button>

                        {pagination && !loading && (
                            <span className="text-xs text-muted-foreground">{pagination.total} ta</span>
                        )}
                    </div>
                </div>

                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-6 w-10 font-semibold">№</TableHead>
                            <TableHead className="font-semibold">F.I.O</TableHead>
                            <TableHead className="hidden sm:table-cell font-semibold">PINFL</TableHead>
                            <TableHead className="hidden md:table-cell font-semibold">Passport</TableHead>
                            <TableHead className="hidden lg:table-cell font-semibold">Rol</TableHead>
                            <TableHead className="hidden xl:table-cell font-semibold">Qo'shilgan</TableHead>
                            <TableHead className="pr-6 font-semibold text-right w-12">Amal</TableHead>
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
                                        <Button variant="outline" size="sm" onClick={fetchAdmins} className="gap-2">
                                            <RefreshCw className="h-3.5 w-3.5" /> Qayta
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : admins.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-32 text-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                                            <Shield className="h-6 w-6 text-muted-foreground" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-sm">Adminlar yo'q</p>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                {search ? "Qidiruv bo'yicha topilmadi" : `"Admin qo'shish" tugmasini bosing`}
                                            </p>
                                        </div>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            admins.map((admin, i) => {
                                const name = admin.full_name_lat || [admin.last_name, admin.first_name].filter(Boolean).join(" ") || admin.pinfl
                                const ini = initials(name)
                                const clr = AVATAR_COLORS[(parseInt(admin.pinfl.slice(-1)) || 0) % AVATAR_COLORS.length]
                                const roleCfg = ROLE_CFG[admin.role]
                                const RoleIcon = roleCfg.icon

                                return (
                                    <TableRow key={admin._id} className="group/row hover:bg-muted/40">
                                        {/* № */}
                                        <TableCell className="pl-6 text-xs text-muted-foreground tabular-nums">
                                            {(page - 1) * PAGE_LIMIT + i + 1}
                                        </TableCell>

                                        {/* F.I.O */}
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className={cn(
                                                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                                                    clr
                                                )}>
                                                    {ini}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold truncate leading-tight">{name}</p>
                                                    {admin.full_name_cyr && (
                                                        <p className="text-[11px] text-muted-foreground truncate">{admin.full_name_cyr}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>

                                        {/* PINFL */}
                                        <TableCell className="hidden sm:table-cell">
                                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                                {admin.pinfl}
                                            </span>
                                        </TableCell>

                                        {/* Passport + sana */}
                                        <TableCell className="hidden md:table-cell">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-xs font-mono font-semibold">{admin.document}</span>
                                                <span className="text-[11px] text-muted-foreground tabular-nums">{admin.birth_date}</span>
                                            </div>
                                        </TableCell>

                                        {/* Rol */}
                                        <TableCell className="hidden lg:table-cell">
                                            <Badge
                                                variant="outline"
                                                className={cn("gap-1.5 text-[11px]", roleCfg.badge)}
                                            >
                                                <RoleIcon className="h-3 w-3" />
                                                {roleCfg.label}
                                            </Badge>
                                        </TableCell>

                                        {/* Qo'shilgan */}
                                        <TableCell className="hidden xl:table-cell text-xs text-muted-foreground tabular-nums">
                                            {new Date(admin.createdAt).toLocaleDateString("uz-UZ")}
                                        </TableCell>

                                        {/* Actions */}
                                        <TableCell className="pr-6">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button
                                                        variant="ghost" size="icon"
                                                        className="h-8 w-8 ml-auto opacity-0 group-hover/row:opacity-100 transition-opacity"
                                                    >
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem
                                                        className="gap-2"
                                                        onClick={() => {
                                                            setRoleChangeAdmin(admin)
                                                            setNewRole(admin.role)
                                                            setRoleChangeOpen(true)
                                                        }}
                                                    >
                                                        <UserCog className="h-3.5 w-3.5" /> Rolni o'zgartirish
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        className="gap-2 text-destructive focus:text-destructive"
                                                        onClick={() => { setDeleteAdmin(admin); setDeleteOpen(true) }}
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" /> O'chirish
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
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

            {/* Add dialog */}
            <AddDialog open={addOpen} onOpenChange={setAddOpen} onSuccess={() => { setPage(1); fetchAdmins() }} />

            {/* Role change dialog */}
            <Dialog open={roleChangeOpen} onOpenChange={setRoleChangeOpen}>
                <DialogContent className="sm:max-w-[360px]">
                    <DialogHeader>
                        <DialogTitle>Rolni o'zgartirish</DialogTitle>
                        <DialogDescription>
                            <span className="font-semibold">{roleChangeAdmin?.full_name_lat}</span> uchun yangi rol tanlang
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-2 py-2">
                        {(Object.entries(ROLE_CFG) as [AdminRole, typeof ROLE_CFG[AdminRole]][]).map(([key, cfg]) => {
                            const Icon = cfg.icon
                            return (
                                <button
                                    key={key}
                                    onClick={() => setNewRole(key)}
                                    className={cn(
                                        "flex items-center gap-3 rounded-lg border p-3 text-left transition-all",
                                        newRole === key ? "border-primary bg-primary/5" : "hover:bg-muted/30"
                                    )}
                                >
                                    <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", cfg.bg)}>
                                        <Icon className={cn("h-4 w-4", cfg.color)} />
                                    </div>
                                    <span className="text-sm font-medium">{cfg.label}</span>
                                    {newRole === key && (
                                        <div className="ml-auto h-4 w-4 rounded-full border-2 border-primary bg-primary" />
                                    )}
                                </button>
                            )
                        })}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRoleChangeOpen(false)} disabled={roleLoading}>
                            Bekor qilish
                        </Button>
                        <Button
                            onClick={handleRoleChange}
                            disabled={roleLoading || newRole === roleChangeAdmin?.role}
                        >
                            {roleLoading
                                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saqlanmoqda...</>
                                : "Saqlash"
                            }
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete dialog */}
            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Adminni o'chirish</AlertDialogTitle>
                        <AlertDialogDescription>
                            <span className="font-semibold">{deleteAdmin?.full_name_lat}</span> adminni
                            o'chirmoqchimisiz? U tizimga kira olmaydi.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={delLoading}>Bekor qilish</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete} disabled={delLoading}
                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                        >
                            {delLoading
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
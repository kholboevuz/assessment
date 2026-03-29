/* eslint-disable react/no-unescaped-entities */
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
    Select, SelectContent, SelectItem,
    SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
    Plus, Pencil, Trash2, Users, Search,
    BookOpen, CalendarDays, GraduationCap,
    RefreshCw, Loader2, ChevronLeft, ChevronRight,
    Eye,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"
import Link from "next/link"


type GroupStatus = "Faol" | "Kutilmoqda" | "Yakunlandi"

interface Group {
    _id: string
    name: string
    description: string
    subject: string
    studentsCount: number
    startDate: string
    endDate: string
    status: GroupStatus
    createdAt: string
}

interface Pagination {
    total: number; page: number; limit: number; totalPages: number
}

interface Stats {
    total: number; faol: number; kutilmoqda: number; yakunlandi: number
}

const PAGE_LIMIT = 15

const SUBJECTS = [
    "AI va Raqamli Texnologiyalar", "Ma'lumotlar Tahlili",
    "Davlat Boshqaruvi", "Loyiha Boshqaruvi",
    "Kiberhavfsizlik", "Moliyaviy Boshqaruv",
    "Inson Resurslari", "Strategik Boshqaruv",
]

const STATUS_FILTERS: { value: "all" | GroupStatus; label: string }[] = [
    { value: "all", label: "Barchasi" },
    { value: "Faol", label: "Faol" },
    { value: "Kutilmoqda", label: "Kutilmoqda" },
    { value: "Yakunlandi", label: "Yakunlandi" },
]

const STATUS_CFG: Record<GroupStatus, { variant: "default" | "secondary" | "outline"; dot: string }> = {
    Faol: { variant: "default", dot: "bg-emerald-400" },
    Kutilmoqda: { variant: "outline", dot: "bg-amber-400" },
    Yakunlandi: { variant: "secondary", dot: "bg-slate-400" },
}

const EMPTY_FORM = {
    name: "", description: "", subject: "",
    studentsCount: "", startDate: "", endDate: "",
    status: "Faol" as GroupStatus,
}

function StatusBadge({ status }: { status: GroupStatus }) {
    const cfg = STATUS_CFG[status]
    return (
        <Badge variant={cfg.variant} className="gap-1.5">
            <span className={cn("inline-block w-1.5 h-1.5 rounded-full shrink-0", cfg.dot)} />
            {status}
        </Badge>
    )
}

function GroupForm({
    values, onChange, disabled,
}: {
    values: typeof EMPTY_FORM
    onChange: (f: string, v: string) => void
    disabled: boolean
}) {
    return (
        <div className="grid gap-4">
            <div className="grid gap-1.5">
                <Label htmlFor="gname">Guruh nomi <span className="text-destructive">*</span></Label>
                <Input id="gname" placeholder="masalan: AI-2024-A" value={values.name}
                    onChange={(e) => onChange("name", e.target.value)} disabled={disabled} />
            </div>
            <div className="grid gap-1.5">
                <Label htmlFor="gsubject">Fan / Kurs <span className="text-destructive">*</span></Label>
                <Select value={values.subject} onValueChange={(v) => onChange("subject", v)} disabled={disabled}>
                    <SelectTrigger id="gsubject" className="w-full"><SelectValue placeholder="Kursni tanlang" /></SelectTrigger>
                    <SelectContent>
                        {SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="grid gap-1.5">
                <Label htmlFor="gdesc">Tavsif</Label>
                <Textarea id="gdesc" placeholder="Guruh haqida qisqacha ma'lumot..." rows={2}
                    value={values.description} onChange={(e) => onChange("description", e.target.value)} disabled={disabled} />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                    <Label htmlFor="gcount">Talabalar soni</Label>
                    <Input id="gcount" type="number" min={0} placeholder="0" value={values.studentsCount}
                        onChange={(e) => onChange("studentsCount", e.target.value)} disabled={disabled} />
                </div>
                <div className="grid gap-1.5">
                    <Label htmlFor="gstatus">Holat</Label>
                    <Select value={values.status} onValueChange={(v) => onChange("status", v)} disabled={disabled}>
                        <SelectTrigger id="gstatus" className="w-full"> <SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Faol">Faol</SelectItem>
                            <SelectItem value="Kutilmoqda">Kutilmoqda</SelectItem>
                            <SelectItem value="Yakunlandi">Yakunlandi</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                    <Label htmlFor="gstart">Boshlanish sanasi</Label>
                    <Input id="gstart" type="date" value={values.startDate}
                        onChange={(e) => onChange("startDate", e.target.value)} disabled={disabled} />
                </div>
                <div className="grid gap-1.5">
                    <Label htmlFor="gend">Tugash sanasi</Label>
                    <Input id="gend" type="date" value={values.endDate}
                        onChange={(e) => onChange("endDate", e.target.value)} disabled={disabled} />
                </div>
            </div>
        </div>
    )
}

function AddDialog({ open, onOpenChange, onSuccess }: {
    open: boolean; onOpenChange: (v: boolean) => void; onSuccess: () => void
}) {
    const [form, setForm] = useState(EMPTY_FORM)
    const [saving, setSaving] = useState(false)
    const reset = () => setForm(EMPTY_FORM)

    const handleSave = async () => {
        if (!form.name.trim() || !form.subject) return
        setSaving(true)
        try {
            await axiosClient.post("/api/groups", {
                name: form.name.trim(), description: form.description.trim(),
                subject: form.subject, studentsCount: Number(form.studentsCount) || 0,
                startDate: form.startDate, endDate: form.endDate, status: form.status,
            })
            toast.success("Guruh muvaffaqiyatli yaratildi")
            reset(); onOpenChange(false); onSuccess()
        } catch (err: unknown) {
            toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Yaratishda xato")
        } finally { setSaving(false) }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset() }}>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>Yangi guruh qo'shish</DialogTitle>
                    <DialogDescription>Yangi o'quv guruhi ma'lumotlarini to'ldiring</DialogDescription>
                </DialogHeader>
                <GroupForm values={form} onChange={(f, v) => setForm((p) => ({ ...p, [f]: v }))} disabled={saving} />
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Bekor qilish</Button>
                    <Button onClick={handleSave} disabled={!form.name.trim() || !form.subject || saving}>
                        {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Yaratilmoqda...</> : "Qo'shish"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function EditDialog({ group, open, onOpenChange, onSuccess }: {
    group: Group | null; open: boolean; onOpenChange: (v: boolean) => void; onSuccess: () => void
}) {
    const [form, setForm] = useState(EMPTY_FORM)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        if (open && group) setForm({
            name: group.name, description: group.description ?? "",
            subject: group.subject, studentsCount: String(group.studentsCount),
            startDate: group.startDate ?? "", endDate: group.endDate ?? "", status: group.status,
        })
    }, [open, group])

    const handleSave = async () => {
        if (!group || !form.name.trim() || !form.subject) return
        setSaving(true)
        try {
            await axiosClient.put(`/api/groups/${group._id}`, {
                name: form.name.trim(), description: form.description.trim(),
                subject: form.subject, studentsCount: Number(form.studentsCount) || 0,
                startDate: form.startDate, endDate: form.endDate, status: form.status,
            })
            toast.success("Guruh ma'lumotlari yangilandi")
            onOpenChange(false); onSuccess()
        } catch (err: unknown) {
            toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Yangilashda xato")
        } finally { setSaving(false) }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>Guruhni tahrirlash</DialogTitle>
                    <DialogDescription>Guruh ma'lumotlarini yangilang</DialogDescription>
                </DialogHeader>
                <GroupForm values={form} onChange={(f, v) => setForm((p) => ({ ...p, [f]: v }))} disabled={saving} />
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Bekor qilish</Button>
                    <Button onClick={handleSave} disabled={!form.name.trim() || !form.subject || saving}>
                        {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saqlanmoqda...</> : "Saqlash"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function RowSkeleton() {
    return (
        <TableRow>
            <TableCell className="pl-6"><div className="flex flex-col gap-1.5"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-40" /></div></TableCell>
            <TableCell><Skeleton className="h-4 w-32" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-8" /></TableCell>
            <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-36" /></TableCell>
            <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
            <TableCell className="pr-6"><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
        </TableRow>
    )
}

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
                {total} ta guruhdan <span className="font-medium">{from}–{to}</span> ko'rsatilmoqda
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

export default function GroupsPage() {
    const [groups, setGroups] = useState<Group[]>([])
    const [pagination, setPagination] = useState<Pagination | null>(null)
    const [stats, setStats] = useState<Stats>({ total: 0, faol: 0, kutilmoqda: 0, yakunlandi: 0 })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const [search, setSearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState<"all" | GroupStatus>("all")
    const [page, setPage] = useState(1)

    const [addOpen, setAddOpen] = useState(false)
    const [editGroup, setEditGroup] = useState<Group | null>(null)
    const [editOpen, setEditOpen] = useState(false)
    const [deleteGroup, setDeleteGroup] = useState<Group | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [deleteLoading, setDeleteLoading] = useState(false)

    useEffect(() => {
        const t = setTimeout(() => { setDebouncedSearch(search); setPage(1) }, 400)
        return () => clearTimeout(t)
    }, [search])

    const fetchGroups = useCallback(async () => {
        setLoading(true); setError(false)
        try {
            const q = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
            if (debouncedSearch) q.set("search", debouncedSearch)
            if (statusFilter !== "all") q.set("status", statusFilter)
            const res = await axiosClient.get(`/api/groups?${q}`)
            setGroups(res.data.data)
            setPagination(res.data.pagination)
            setStats(res.data.stats)
        } catch {
            setError(true)
            toast.error("Guruhlarni yuklashda xato")
        } finally { setLoading(false) }
    }, [page, debouncedSearch, statusFilter])

    useEffect(() => { fetchGroups() }, [fetchGroups])

    const handleDelete = async () => {
        if (!deleteGroup) return
        setDeleteLoading(true)
        try {
            await axiosClient.delete(`/api/groups/${deleteGroup._id}`)
            toast.success(`"${deleteGroup.name}" guruhi o'chirildi`)
            setDeleteOpen(false); setDeleteGroup(null)
            if (groups.length === 1 && page > 1) setPage((p) => p - 1)
            else fetchGroups()
        } catch {
            toast.error("O'chirishda xato")
        } finally { setDeleteLoading(false) }
    }

    const statCards = [
        { label: "Jami guruhlar", value: stats.total, icon: GraduationCap, bg: "bg-muted", color: "text-muted-foreground" },
        { label: "Faol guruhlar", value: stats.faol, icon: BookOpen, bg: "bg-emerald-500/10", color: "text-emerald-600" },
        { label: "Jami talabalar", value: groups.reduce((s, g) => s + g.studentsCount, 0), icon: Users, bg: "bg-muted", color: "text-muted-foreground" },
    ]

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Guruhlar</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">Barcha o'quv guruhlarini boshqaring</p>
                </div>
                <Button className="gap-2 self-start sm:self-auto" onClick={() => setAddOpen(true)}>
                    <Plus className="h-4 w-4" /> Guruh qo'shish
                </Button>
            </div>

            {/* Stats */}
            <div className="grid gap-4 sm:grid-cols-3">
                {statCards.map((card) => {
                    const Icon = card.icon
                    return (
                        <div key={card.label} className="rounded-lg border bg-card p-4 flex items-center gap-4">
                            <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", card.bg)}>
                                <Icon className={cn("h-5 w-5", card.color)} />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">{card.label}</p>
                                {loading
                                    ? <Skeleton className="h-7 w-10 mt-0.5" />
                                    : <p className="text-2xl font-bold">{card.value}</p>
                                }
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Table */}
            <div className="rounded-lg border bg-card">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-4 border-b">
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input placeholder="Guruh qidirish..." value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="h-8 w-full sm:w-[220px] pl-8 text-sm" />
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchGroups} disabled={loading}>
                            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                        </Button>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-1">
                        {STATUS_FILTERS.map((f) => (
                            <button key={f.value}
                                onClick={() => { setStatusFilter(f.value); setPage(1) }}
                                className={cn(
                                    "rounded-md px-3 py-1 text-xs font-medium transition-all",
                                    statusFilter === f.value
                                        ? "bg-background text-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>

                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-6 font-semibold">Guruh nomi</TableHead>
                            <TableHead className="font-semibold">Fan / Kurs</TableHead>
                            <TableHead className="font-semibold hidden md:table-cell">
                                <div className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Talabalar</div>
                            </TableHead>
                            <TableHead className="font-semibold hidden lg:table-cell">
                                <div className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Muddati</div>
                            </TableHead>
                            <TableHead className="font-semibold">Holat</TableHead>
                            <TableHead className="pr-6 font-semibold text-right">Amallar</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />)
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <p className="text-sm text-muted-foreground">Yuklashda xato yuz berdi</p>
                                        <Button variant="outline" size="sm" onClick={fetchGroups} className="gap-2">
                                            <RefreshCw className="h-3.5 w-3.5" /> Qayta urinish
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : groups.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                    {search || statusFilter !== "all" ? "Qidiruv bo'yicha guruhlar topilmadi" : "Hali guruhlar qo'shilmagan"}
                                </TableCell>
                            </TableRow>
                        ) : (
                            groups.map((group) => (
                                <TableRow key={group._id} className="group/row hover:bg-muted/40">
                                    <TableCell className="pl-6">
                                        <div>
                                            <p className="font-semibold">{group.name}</p>
                                            {group.description && (
                                                <p className="text-xs text-muted-foreground line-clamp-1 max-w-[200px] mt-0.5">{group.description}</p>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground">{group.subject}</TableCell>
                                    <TableCell className="hidden md:table-cell">
                                        <div className="flex items-center gap-1.5">
                                            <Users className="h-3.5 w-3.5 text-muted-foreground" />
                                            <span className="text-sm font-medium tabular-nums">{group.studentsCount}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground tabular-nums">
                                        {group.startDate && group.endDate ? `${group.startDate} – ${group.endDate}` : "—"}
                                    </TableCell>
                                    <TableCell><StatusBadge status={group.status} /></TableCell>
                                    <TableCell className="pr-6">
                                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover/row:opacity-100 transition-opacity">
                                            <Button variant="ghost" size="icon" className="h-8 w-8"
                                                onClick={() => { setEditGroup(group); setEditOpen(true) }}>
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Button>
                                            <Button variant="ghost" size="icon"
                                                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                                onClick={() => { setDeleteGroup(group); setDeleteOpen(true) }}>
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                            <Link href={`/dashboard/admin/groups/${group._id}`} >
                                                <Button variant="ghost" size="icon"
                                                    className="h-8 w-8 ">
                                                    <Eye className="h-3.5 w-3.5" />
                                                </Button>
                                            </Link>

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

            <AddDialog open={addOpen} onOpenChange={setAddOpen} onSuccess={() => { setPage(1); fetchGroups() }} />
            <EditDialog group={editGroup} open={editOpen} onOpenChange={setEditOpen} onSuccess={fetchGroups} />

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Guruhni o'chirish</AlertDialogTitle>
                        <AlertDialogDescription>
                            <span className="font-semibold">{deleteGroup?.name}</span> guruhini
                            o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteLoading}>Bekor qilish</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} disabled={deleteLoading}
                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
                            {deleteLoading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />O'chirilmoqda...</> : "O'chirish"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
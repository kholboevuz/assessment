/* eslint-disable react/no-unescaped-entities */
"use client"

import { useState, useEffect, useCallback } from "react"
import {
    Table, TableBody, TableCell, TableHead,
    TableHeader, TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
    Select, SelectContent, SelectItem,
    SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
    Search, Users, UserCheck, UserX,
    Download, RefreshCw, ChevronLeft, ChevronRight,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"


// ── Types ─────────────────────────────────────────────────────────────────────

interface GroupRef { _id: string; name: string }

interface Participant {
    _id: string
    group_id: GroupRef | string
    pinfl: string
    document: string
    birth_date: string
    full_name_lat: string
    full_name_cyr: string
    first_name: string
    last_name: string
    sex: number
    createdAt: string
}

interface Pagination { total: number; page: number; limit: number; totalPages: number }
interface Stats { total: number; erkak: number; ayol: number }
interface ApiResp { success: boolean; data: Participant[]; pagination: Pagination; stats: Stats; groups: GroupRef[] }

const PAGE_LIMIT = 20

const COLORS = [
    "bg-blue-500/15 text-blue-700",
    "bg-violet-500/15 text-violet-700",
    "bg-emerald-500/15 text-emerald-700",
    "bg-amber-500/15 text-amber-700",
    "bg-rose-500/15 text-rose-700",
    "bg-cyan-500/15 text-cyan-700",
]

function initials(name: string) {
    const p = name.trim().split(/\s+/)
    return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase()
}

function groupName(g: Participant["group_id"]): string {
    return g && typeof g === "object" ? g.name : "—"
}

function RowSkeleton() {
    return (
        <TableRow>
            <TableCell className="pl-6"><Skeleton className="h-4 w-6" /></TableCell>
            <TableCell>
                <div className="flex items-center gap-2.5">
                    <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                    <div className="flex flex-col gap-1.5"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-24" /></div>
                </div>
            </TableCell>
            <TableCell className="hidden sm:table-cell"><Skeleton className="h-3 w-32" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-3 w-20" /></TableCell>
            <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
            <TableCell className="hidden xl:table-cell"><Skeleton className="h-5 w-14 rounded-full" /></TableCell>
            <TableCell className="hidden lg:table-cell pr-6"><Skeleton className="h-3 w-20" /></TableCell>
        </TableRow>
    )
}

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

export default function ParticipantsPage() {
    const [list, setList] = useState<Participant[]>([])
    const [pagination, setPagination] = useState<Pagination | null>(null)
    const [stats, setStats] = useState<Stats>({ total: 0, erkak: 0, ayol: 0 })
    const [groups, setGroups] = useState<GroupRef[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const [search, setSearch] = useState("")
    const [debSearch, setDebSearch] = useState("")
    const [groupF, setGroupF] = useState("all")
    const [sexF, setSexF] = useState("all")
    const [page, setPage] = useState(1)

    useEffect(() => {
        const t = setTimeout(() => { setDebSearch(search); setPage(1) }, 400)
        return () => clearTimeout(t)
    }, [search])

    const fetchList = useCallback(async () => {
        setLoading(true); setError(false)
        try {
            const q = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) })
            if (debSearch) q.set("search", debSearch)
            if (groupF !== "all") q.set("group_id", groupF)
            if (sexF !== "all") q.set("sex", sexF)

            const res = await axiosClient.get<ApiResp>(`/api/participants?${q}`)
            setList(res.data.data)
            setPagination(res.data.pagination)
            setStats(res.data.stats)
            if (res.data.groups?.length) setGroups(res.data.groups)
        } catch {
            setError(true)
            toast.error("Ishtirokchilarni yuklashda xato")
        } finally { setLoading(false) }
    }, [page, debSearch, groupF, sexF])

    useEffect(() => { fetchList() }, [fetchList])

    const handleExport = async () => {
        try {
            const res = await axiosClient.get("/api/participants/export", { responseType: "blob" })
            const url = URL.createObjectURL(new Blob([res.data]))
            const a = Object.assign(document.createElement("a"), {
                href: url,
                download: `ishtirokchilar_${new Date().toISOString().slice(0, 10)}.xlsx`,
            })
            a.click()
            URL.revokeObjectURL(url)
        } catch { toast.error("Export xatosi") }
    }

    return (
        <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Ishtirokchilar</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Barcha guruhlardagi ro'yxatdan o'tgan ishtirokchilar
                    </p>
                </div>
                <Button variant="outline" size="sm" className="gap-2 self-start sm:self-auto" onClick={handleExport}>
                    <Download className="h-3.5 w-3.5" /> Excel export
                </Button>
            </div>

            {/* Stats */}
            <div className="grid gap-4 grid-cols-3">
                {[
                    { label: "Jami", value: stats.total, Icon: Users, bg: "bg-muted", cl: "text-muted-foreground" },
                    { label: "Erkak", value: stats.erkak, Icon: UserCheck, bg: "bg-blue-500/10", cl: "text-blue-600" },
                    { label: "Ayol", value: stats.ayol, Icon: UserX, bg: "bg-rose-500/10", cl: "text-rose-600" },
                ].map(({ label, value, Icon, bg, cl }) => (
                    <div key={label} className="rounded-lg border bg-card p-4 flex items-center gap-3">
                        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", bg)}>
                            <Icon className={cn("h-4 w-4", cl)} />
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">{label}</p>
                            {loading ? <Skeleton className="h-6 w-10 mt-0.5" /> : <p className="text-xl font-bold">{value}</p>}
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
                            placeholder="Ism, PINFL, passport bo'yicha..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 pl-8 text-sm w-full sm:w-[280px]"
                        />
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                        {/* Guruh */}
                        <Select value={groupF} onValueChange={(v) => { setGroupF(v); setPage(1) }}>
                            <SelectTrigger className="h-8 w-[160px] text-sm">
                                <SelectValue placeholder="Guruh" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Barcha guruh</SelectItem>
                                {groups.map((g) => (
                                    <SelectItem key={g._id} value={g._id}>{g.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Jins */}
                        <Select value={sexF} onValueChange={(v) => { setSexF(v); setPage(1) }}>
                            <SelectTrigger className="h-8 w-[110px] text-sm">
                                <SelectValue placeholder="Jins" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Barcha</SelectItem>
                                <SelectItem value="1">Erkak</SelectItem>
                                <SelectItem value="2">Ayol</SelectItem>
                            </SelectContent>
                        </Select>

                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchList} disabled={loading}>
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
                            <TableHead className="font-semibold hidden sm:table-cell">PINFL</TableHead>
                            <TableHead className="font-semibold hidden md:table-cell">Passport</TableHead>
                            <TableHead className="font-semibold hidden lg:table-cell">Guruh</TableHead>
                            <TableHead className="font-semibold hidden xl:table-cell">Jins</TableHead>
                            <TableHead className="font-semibold hidden lg:table-cell pr-6">Qo'shilgan</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 8 }).map((_, i) => <RowSkeleton key={i} />)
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
                                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                                    {search || groupF !== "all" || sexF !== "all"
                                        ? "Qidiruv bo'yicha topilmadi"
                                        : "Hali ishtirokchilar yo'q"
                                    }
                                </TableCell>
                            </TableRow>
                        ) : (
                            list.map((p, i) => {
                                const name = p.full_name_lat ||
                                    [p.last_name, p.first_name].filter(Boolean).join(" ") || p.pinfl
                                const ini = initials(name)
                                const clr = COLORS[(parseInt(p.pinfl.slice(-1)) || 0) % COLORS.length]
                                const grp = groupName(p.group_id)

                                return (
                                    <TableRow key={p._id} className="hover:bg-muted/40">
                                        {/* № */}
                                        <TableCell className="pl-6 text-xs text-muted-foreground tabular-nums">
                                            {(page - 1) * PAGE_LIMIT + i + 1}
                                        </TableCell>

                                        {/* F.I.O */}
                                        <TableCell>
                                            <div className="flex items-center gap-2.5">
                                                <div className={cn(
                                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                                                    clr
                                                )}>
                                                    {ini}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium truncate leading-tight">{name}</p>
                                                    {p.full_name_cyr && (
                                                        <p className="text-[11px] text-muted-foreground truncate">{p.full_name_cyr}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>

                                        {/* PINFL */}
                                        <TableCell className="hidden sm:table-cell">
                                            <span className="font-mono text-xs text-muted-foreground tabular-nums">{p.pinfl}</span>
                                        </TableCell>

                                        {/* Passport + sana */}
                                        <TableCell className="hidden md:table-cell">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-xs font-mono font-semibold">{p.document}</span>
                                                <span className="text-[11px] text-muted-foreground tabular-nums">{p.birth_date}</span>
                                            </div>
                                        </TableCell>

                                        {/* Guruh */}
                                        <TableCell className="hidden lg:table-cell">
                                            {grp !== "—" ? (
                                                <Badge variant="outline" className="text-[11px] font-mono">{grp}</Badge>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">—</span>
                                            )}
                                        </TableCell>

                                        {/* Jins */}
                                        <TableCell className="hidden xl:table-cell">
                                            <Badge variant={p.sex === 1 ? "outline" : "secondary"} className="text-[11px]">
                                                {p.sex === 1 ? "Erkak" : "Ayol"}
                                            </Badge>
                                        </TableCell>

                                        {/* Sana */}
                                        <TableCell className="hidden lg:table-cell pr-6 text-xs text-muted-foreground tabular-nums">
                                            {new Date(p.createdAt).toLocaleDateString("uz-UZ")}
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
        </div>
    )
}
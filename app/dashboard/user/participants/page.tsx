/* eslint-disable react/no-unescaped-entities */
"use client"

import { useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Search,
    Users,
    UserCheck,
    UserX,
    Download,
} from "lucide-react"
import { cn } from "@/lib/utils"

// ── Types ─────────────────────────────────────────────────────────────────────

type ParticipantStatus = "Faol" | "Nofaol" | "Kutilmoqda"

interface Participant {
    id: number
    fullName: string
    pinfl: string
    organization: string
    group: string
    email: string
    phone: string
    status: ParticipantStatus
    registeredAt: string
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const participants: Participant[] = [
    { id: 1, fullName: "Abdullayev Jasur Baxtiyorovich", pinfl: "31205987654321", organization: "Moliya vazirligi", group: "AI-2024-A", email: "jasur@gov.uz", phone: "+998901234567", status: "Faol", registeredAt: "2024-03-01" },
    { id: 2, fullName: "Karimova Nilufar Ergashevna", pinfl: "28091998765432", organization: "Iqtisodiyot vazirligi", group: "DSBA-2024-B", email: "nilufar@gov.uz", phone: "+998901234568", status: "Faol", registeredAt: "2024-03-05" },
    { id: 3, fullName: "Toshmatov Bekzod Hamidovich", pinfl: "14071995654321", organization: "Raqamlashtirish vazirligi", group: "AI-2024-A", email: "bekzod@gov.uz", phone: "+998901234569", status: "Nofaol", registeredAt: "2024-03-07" },
    { id: 4, fullName: "Yusupova Mohira Alievna", pinfl: "22031997543210", organization: "Davlat soliq qo'mitasi", group: "GOV-2024-C", email: "mohira@gov.uz", phone: "+998901234570", status: "Faol", registeredAt: "2024-03-10" },
    { id: 5, fullName: "Xolmatov Sanjar Ravshanboyevich", pinfl: "05121993432109", organization: "Ichki ishlar vazirligi", group: "PM-2024-D", email: "sanjar@gov.uz", phone: "+998901234571", status: "Kutilmoqda", registeredAt: "2024-03-12" },
    { id: 6, fullName: "Nazarova Dildora Umarovna", pinfl: "17061990321098", organization: "Sog'liqni saqlash vazirligi", group: "CYBER-2024-E", email: "dildora@gov.uz", phone: "+998901234572", status: "Faol", registeredAt: "2024-03-15" },
    { id: 7, fullName: "Rahimov Otabek Vohidovich", pinfl: "09091988210987", organization: "Ta'lim vazirligi", group: "AI-2024-A", email: "otabek@gov.uz", phone: "+998901234573", status: "Faol", registeredAt: "2024-03-18" },
    { id: 8, fullName: "Ergasheva Sabina Toxirovna", pinfl: "03041996109876", organization: "Adliya vazirligi", group: "DSBA-2024-B", email: "sabina@gov.uz", phone: "+998901234574", status: "Nofaol", registeredAt: "2024-03-20" },
    { id: 9, fullName: "Mirzayev Husan Nematovich", pinfl: "28021994098765", organization: "Energetika vazirligi", group: "GOV-2024-C", email: "husan@gov.uz", phone: "+998901234575", status: "Kutilmoqda", registeredAt: "2024-03-22" },
    { id: 10, fullName: "Qodirov Ulugbek Alimjonovich", pinfl: "15111991987654", organization: "Qishloq xo'jaligi vazirligi", group: "PM-2024-D", email: "ulugbek@gov.uz", phone: "+998901234576", status: "Faol", registeredAt: "2024-03-25" },
    { id: 11, fullName: "Hasanova Zulfiya Mirzayevna", pinfl: "07081993876543", organization: "Transport vazirligi", group: "CYBER-2024-E", email: "zulfiya@gov.uz", phone: "+998901234577", status: "Faol", registeredAt: "2024-03-28" },
    { id: 12, fullName: "Normatov Firdavs Shamsiyevich", pinfl: "19031989765432", organization: "Mudofaa vazirligi", group: "AI-2024-A", email: "firdavs@gov.uz", phone: "+998901234578", status: "Nofaol", registeredAt: "2024-04-01" },
]

// ── Status config ─────────────────────────────────────────────────────────────

const statusConfig: Record<ParticipantStatus, { variant: "default" | "secondary" | "outline" }> = {
    Faol: { variant: "default" },
    Nofaol: { variant: "secondary" },
    Kutilmoqda: { variant: "outline" },
}

// ── Avatar initials ───────────────────────────────────────────────────────────

function getInitials(name: string) {
    const parts = name.split(" ")
    return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")
}

const avatarColors = [
    "bg-blue-500/15 text-blue-600",
    "bg-violet-500/15 text-violet-600",
    "bg-amber-500/15 text-amber-600",
    "bg-emerald-500/15 text-emerald-600",
    "bg-rose-500/15 text-rose-600",
    "bg-cyan-500/15 text-cyan-600",
]

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ParticipantsPage() {
    const [search, setSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState<"all" | ParticipantStatus>("all")
    const [groupFilter, setGroupFilter] = useState("all")

    const groups = ["all", ...Array.from(new Set(participants.map((p) => p.group)))]

    const filtered = participants.filter((p) => {
        const q = search.toLowerCase()
        const matchSearch =
            p.fullName.toLowerCase().includes(q) ||
            p.pinfl.includes(q) ||
            p.organization.toLowerCase().includes(q) ||
            p.email.toLowerCase().includes(q)
        const matchStatus = statusFilter === "all" || p.status === statusFilter
        const matchGroup = groupFilter === "all" || p.group === groupFilter
        return matchSearch && matchStatus && matchGroup
    })

    const activeCount = participants.filter((p) => p.status === "Faol").length
    const inactiveCount = participants.filter((p) => p.status === "Nofaol").length

    return (
        <div className="flex flex-col gap-6">
            {/* ── Header ── */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Ishtirokchilar</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Tizimga ro'yxatdan o'tgan barcha nomzodlar
                    </p>
                </div>
                <Button variant="outline" size="sm" className="gap-2 self-start sm:self-auto">
                    <Download className="h-3.5 w-3.5" /> Excel export
                </Button>
            </div>

            {/* ── Stat cards ── */}
            <div className="grid gap-4 grid-cols-3">
                <div className="rounded-lg border bg-card p-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Jami</p>
                        <p className="text-xl font-bold">{participants.length}</p>
                    </div>
                </div>
                <div className="rounded-lg border bg-card p-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10">
                        <UserCheck className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Faol</p>
                        <p className="text-xl font-bold">{activeCount}</p>
                    </div>
                </div>
                <div className="rounded-lg border bg-card p-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                        <UserX className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Nofaol</p>
                        <p className="text-xl font-bold">{inactiveCount}</p>
                    </div>
                </div>
            </div>

            {/* ── Table card ── */}
            <div className="rounded-lg border bg-card">
                {/* Toolbar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center p-4 border-b">
                    <div className="relative flex-1">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Ism, PINFL, tashkilot bo'yicha qidirish..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 pl-8 text-sm w-full sm:w-[300px]"
                        />
                    </div>
                    <div className="flex gap-2">
                        <Select
                            value={statusFilter}
                            onValueChange={(v) => setStatusFilter(v as "all" | ParticipantStatus)}
                        >
                            <SelectTrigger className="h-8 w-[140px] text-sm">
                                <SelectValue placeholder="Holat" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Barcha holat</SelectItem>
                                <SelectItem value="Faol">Faol</SelectItem>
                                <SelectItem value="Nofaol">Nofaol</SelectItem>
                                <SelectItem value="Kutilmoqda">Kutilmoqda</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={groupFilter} onValueChange={setGroupFilter}>
                            <SelectTrigger className="h-8 w-[150px] text-sm">
                                <SelectValue placeholder="Guruh" />
                            </SelectTrigger>
                            <SelectContent>
                                {groups.map((g) => (
                                    <SelectItem key={g} value={g}>
                                        {g === "all" ? "Barcha guruh" : g}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0 ml-auto hidden sm:block">
                        {filtered.length} ta nomzod
                    </span>
                </div>

                {/* Table */}
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-6 font-semibold w-8">№</TableHead>
                            <TableHead className="font-semibold">F.I.O</TableHead>
                            <TableHead className="font-semibold hidden sm:table-cell">PINFL</TableHead>
                            <TableHead className="font-semibold hidden md:table-cell">Tashkilot</TableHead>
                            <TableHead className="font-semibold hidden lg:table-cell">Guruh</TableHead>
                            <TableHead className="font-semibold hidden xl:table-cell">Telefon</TableHead>
                            <TableHead className="font-semibold">Holat</TableHead>
                            <TableHead className="font-semibold hidden lg:table-cell pr-6">Ro'yxatdan o'tgan</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                                    Ishtirokchilar topilmadi
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((p, i) => (
                                <TableRow key={p.id} className="hover:bg-muted/40">
                                    <TableCell className="pl-6 text-muted-foreground text-xs">
                                        {i + 1}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2.5">
                                            <div
                                                className={cn(
                                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                                                    avatarColors[p.id % avatarColors.length]
                                                )}
                                            >
                                                {getInitials(p.fullName)}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium truncate">{p.fullName}</p>
                                                <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden sm:table-cell">
                                        <span className="font-mono text-xs text-muted-foreground">
                                            {p.pinfl}
                                        </span>
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground max-w-[180px]">
                                        <p className="truncate">{p.organization}</p>
                                    </TableCell>
                                    <TableCell className="hidden lg:table-cell">
                                        <Badge variant="outline" className="text-[11px] font-mono">
                                            {p.group}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="hidden xl:table-cell text-sm text-muted-foreground">
                                        {p.phone}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={statusConfig[p.status].variant} className="text-[11px]">
                                            {p.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="hidden lg:table-cell pr-6 text-sm text-muted-foreground tabular-nums">
                                        {p.registeredAt}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
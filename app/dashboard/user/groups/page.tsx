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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
    Plus,
    Pencil,
    Trash2,
    Users,
    Search,
    BookOpen,
    CalendarDays,
    GraduationCap,
} from "lucide-react"

// ── Types ─────────────────────────────────────────────────────────────────────

interface Group {
    id: number
    name: string
    description: string
    subject: string
    studentsCount: number
    startDate: string
    endDate: string
    status: "Faol" | "Kutilmoqda" | "Yakunlandi"
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const initialGroups: Group[] = [
    {
        id: 1,
        name: "AI-2024-A",
        description: "Sun'iy intellekt va raqamli texnologiyalar bo'yicha asosiy guruh",
        subject: "AI va Raqamli Texnologiyalar",
        studentsCount: 24,
        startDate: "2024-03-01",
        endDate: "2024-06-01",
        status: "Faol",
    },
    {
        id: 2,
        name: "DSBA-2024-B",
        description: "Ma'lumotlar tahlili va biznes analitika kursi",
        subject: "Ma'lumotlar Tahlili",
        studentsCount: 18,
        startDate: "2024-04-01",
        endDate: "2024-07-01",
        status: "Faol",
    },
    {
        id: 3,
        name: "GOV-2024-C",
        description: "Davlat boshqaruvi asoslari bo'yicha malaka oshirish",
        subject: "Davlat Boshqaruvi",
        studentsCount: 30,
        startDate: "2024-01-15",
        endDate: "2024-04-15",
        status: "Yakunlandi",
    },
    {
        id: 4,
        name: "PM-2024-D",
        description: "Loyiha boshqaruvi bo'yicha professional kurs",
        subject: "Loyiha Boshqaruvi",
        studentsCount: 15,
        startDate: "2024-05-01",
        endDate: "2024-08-01",
        status: "Kutilmoqda",
    },
    {
        id: 5,
        name: "CYBER-2024-E",
        description: "Kiberhavfsizlik bo'yicha asosiy kurs",
        subject: "Kiberhavfsizlik",
        studentsCount: 20,
        startDate: "2024-03-15",
        endDate: "2024-06-15",
        status: "Faol",
    },
]

const subjects = [
    "AI va Raqamli Texnologiyalar",
    "Ma'lumotlar Tahlili",
    "Davlat Boshqaruvi",
    "Loyiha Boshqaruvi",
    "Kiberhavfsizlik",
    "Moliyaviy Boshqaruv",
]

const emptyForm = {
    name: "",
    description: "",
    subject: "",
    studentsCount: "",
    startDate: "",
    endDate: "",
    status: "Faol" as Group["status"],
}

// ── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: Group["status"] }) {
    const variants = {
        Faol: { variant: "default" as const, className: "" },
        Kutilmoqda: { variant: "outline" as const, className: "" },
        Yakunlandi: { variant: "secondary" as const, className: "" },
    }
    const { variant, className } = variants[status]
    return (
        <Badge variant={variant} className={className}>
            {status}
        </Badge>
    )
}

// ── Group Form (shared for Add & Edit) ────────────────────────────────────────

interface GroupFormProps {
    values: typeof emptyForm
    onChange: (field: string, value: string) => void
}

function GroupForm({ values, onChange }: GroupFormProps) {
    return (
        <div className="grid gap-4">
            {/* Name */}
            <div className="grid gap-1.5">
                <Label htmlFor="name">Guruh nomi <span className="text-destructive">*</span></Label>
                <Input
                    id="name"
                    placeholder="masalan: AI-2024-A"
                    value={values.name}
                    onChange={(e) => onChange("name", e.target.value)}
                />
            </div>

            {/* Subject */}
            <div className="grid gap-1.5">
                <Label htmlFor="subject">Fan / Kurs <span className="text-destructive">*</span></Label>
                <Select value={values.subject} onValueChange={(v) => onChange("subject", v)}>
                    <SelectTrigger id="subject">
                        <SelectValue placeholder="Kursni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                        {subjects.map((s) => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Description */}
            <div className="grid gap-1.5">
                <Label htmlFor="description">Tavsif</Label>
                <Textarea
                    id="description"
                    placeholder="Guruh haqida qisqacha ma'lumot..."
                    rows={2}
                    value={values.description}
                    onChange={(e) => onChange("description", e.target.value)}
                />
            </div>

            {/* Students count + Status */}
            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                    <Label htmlFor="studentsCount">Talabalar soni</Label>
                    <Input
                        id="studentsCount"
                        type="number"
                        min={0}
                        placeholder="0"
                        value={values.studentsCount}
                        onChange={(e) => onChange("studentsCount", e.target.value)}
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label htmlFor="status">Holat</Label>
                    <Select value={values.status} onValueChange={(v) => onChange("status", v)}>
                        <SelectTrigger id="status">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Faol">Faol</SelectItem>
                            <SelectItem value="Kutilmoqda">Kutilmoqda</SelectItem>
                            <SelectItem value="Yakunlandi">Yakunlandi</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                    <Label htmlFor="startDate">Boshlanish sanasi</Label>
                    <Input
                        id="startDate"
                        type="date"
                        value={values.startDate}
                        onChange={(e) => onChange("startDate", e.target.value)}
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label htmlFor="endDate">Tugash sanasi</Label>
                    <Input
                        id="endDate"
                        type="date"
                        value={values.endDate}
                        onChange={(e) => onChange("endDate", e.target.value)}
                    />
                </div>
            </div>
        </div>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function GroupsPage() {
    const [groups, setGroups] = useState<Group[]>(initialGroups)
    const [search, setSearch] = useState("")

    // Add dialog
    const [addOpen, setAddOpen] = useState(false)
    const [addForm, setAddForm] = useState(emptyForm)

    // Edit dialog
    const [editOpen, setEditOpen] = useState(false)
    const [editForm, setEditForm] = useState(emptyForm)
    const [editId, setEditId] = useState<number | null>(null)

    // ── Filtered ───────────────────────────────────────────────────────────────
    const filtered = groups.filter(
        (g) =>
            g.name.toLowerCase().includes(search.toLowerCase()) ||
            g.subject.toLowerCase().includes(search.toLowerCase()) ||
            g.description.toLowerCase().includes(search.toLowerCase())
    )

    // ── Add ────────────────────────────────────────────────────────────────────
    const handleAdd = () => {
        if (!addForm.name || !addForm.subject) return
        const newGroup: Group = {
            id: Date.now(),
            name: addForm.name,
            description: addForm.description,
            subject: addForm.subject,
            studentsCount: Number(addForm.studentsCount) || 0,
            startDate: addForm.startDate,
            endDate: addForm.endDate,
            status: addForm.status,
        }
        setGroups((prev) => [newGroup, ...prev])
        setAddForm(emptyForm)
        setAddOpen(false)
    }

    // ── Edit ───────────────────────────────────────────────────────────────────
    const openEdit = (group: Group) => {
        setEditId(group.id)
        setEditForm({
            name: group.name,
            description: group.description,
            subject: group.subject,
            studentsCount: String(group.studentsCount),
            startDate: group.startDate,
            endDate: group.endDate,
            status: group.status,
        })
        setEditOpen(true)
    }

    const handleEdit = () => {
        if (!editForm.name || !editForm.subject) return
        setGroups((prev) =>
            prev.map((g) =>
                g.id === editId
                    ? {
                        ...g,
                        name: editForm.name,
                        description: editForm.description,
                        subject: editForm.subject,
                        studentsCount: Number(editForm.studentsCount) || 0,
                        startDate: editForm.startDate,
                        endDate: editForm.endDate,
                        status: editForm.status,
                    }
                    : g
            )
        )
        setEditOpen(false)
        setEditId(null)
    }

    // ── Delete ─────────────────────────────────────────────────────────────────
    const handleDelete = (id: number) => {
        setGroups((prev) => prev.filter((g) => g.id !== id))
    }

    // ── Form field change ──────────────────────────────────────────────────────
    const handleAddChange = (field: string, value: string) =>
        setAddForm((prev) => ({ ...prev, [field]: value }))

    const handleEditChange = (field: string, value: string) =>
        setEditForm((prev) => ({ ...prev, [field]: value }))

    // ── Stats ──────────────────────────────────────────────────────────────────
    const totalStudents = groups.reduce((s, g) => s + g.studentsCount, 0)
    const activeCount = groups.filter((g) => g.status === "Faol").length

    return (
        <div className="flex flex-col gap-6">
            {/* ── Header ── */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Guruhlar</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Barcha o'quv guruhlarini boshqaring
                    </p>
                </div>

                {/* Add dialog */}
                <Dialog open={addOpen} onOpenChange={setAddOpen}>
                    <DialogTrigger asChild>
                        <Button className="gap-2 self-start sm:self-auto">
                            <Plus className="h-4 w-4" /> Guruh qo'shish
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[480px]">
                        <DialogHeader>
                            <DialogTitle>Yangi guruh qo'shish</DialogTitle>
                            <DialogDescription>
                                Yangi o'quv guruhi ma'lumotlarini to'ldiring
                            </DialogDescription>
                        </DialogHeader>
                        <GroupForm values={addForm} onChange={handleAddChange} />
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setAddOpen(false)}>
                                Bekor qilish
                            </Button>
                            <Button onClick={handleAdd} disabled={!addForm.name || !addForm.subject}>
                                Qo'shish
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* ── Stat cards ── */}
            <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border bg-card p-4 flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                        <GraduationCap className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">Jami guruhlar</p>
                        <p className="text-2xl font-bold">{groups.length}</p>
                    </div>
                </div>
                <div className="rounded-lg border bg-card p-4 flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                        <BookOpen className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">Faol guruhlar</p>
                        <p className="text-2xl font-bold">{activeCount}</p>
                    </div>
                </div>
                <div className="rounded-lg border bg-card p-4 flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                        <Users className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">Jami talabalar</p>
                        <p className="text-2xl font-bold">{totalStudents}</p>
                    </div>
                </div>
            </div>

            {/* ── Table card ── */}
            <div className="rounded-lg border bg-card">
                {/* Table toolbar */}
                <div className="flex items-center justify-between gap-4 p-4 border-b">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Guruh qidirish..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 w-[240px] pl-8 text-sm"
                        />
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {filtered.length} ta guruh
                    </p>
                </div>

                {/* Table */}
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-6 font-semibold">Guruh nomi</TableHead>
                            <TableHead className="font-semibold">Fan / Kurs</TableHead>
                            <TableHead className="font-semibold hidden md:table-cell">Talabalar</TableHead>
                            <TableHead className="font-semibold hidden lg:table-cell">
                                <div className="flex items-center gap-1.5">
                                    <CalendarDays className="h-3.5 w-3.5" /> Muddati
                                </div>
                            </TableHead>
                            <TableHead className="font-semibold">Holat</TableHead>
                            <TableHead className="pr-6 font-semibold text-right">Amallar</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                    Guruhlar topilmadi
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((group) => (
                                <TableRow key={group.id} className="group/row">
                                    <TableCell className="pl-6">
                                        <div>
                                            <p className="font-semibold">{group.name}</p>
                                            <p className="text-xs text-muted-foreground line-clamp-1 max-w-[180px]">
                                                {group.description}
                                            </p>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm">{group.subject}</TableCell>
                                    <TableCell className="hidden md:table-cell">
                                        <div className="flex items-center gap-1.5">
                                            <Users className="h-3.5 w-3.5 text-muted-foreground" />
                                            <span className="text-sm font-medium">{group.studentsCount}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden lg:table-cell">
                                        {group.startDate && group.endDate ? (
                                            <p className="text-sm text-muted-foreground tabular-nums">
                                                {group.startDate} – {group.endDate}
                                            </p>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={group.status} />
                                    </TableCell>
                                    <TableCell className="pr-6">
                                        <div className="flex items-center justify-end gap-1">
                                            {/* Edit */}
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 opacity-0 group-hover/row:opacity-100 transition-opacity"
                                                onClick={() => openEdit(group)}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Button>

                                            {/* Delete */}
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 opacity-0 group-hover/row:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>
                                                            Guruhni o'chirish
                                                        </AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            <span className="font-semibold">{group.name}</span>{" "}
                                                            guruhini o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
                                                        <AlertDialogAction
                                                            onClick={() => handleDelete(group.id)}
                                                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                                                        >
                                                            O'chirish
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* ── Edit dialog ── */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>Guruhni tahrirlash</DialogTitle>
                        <DialogDescription>
                            Guruh ma'lumotlarini yangilang
                        </DialogDescription>
                    </DialogHeader>
                    <GroupForm values={editForm} onChange={handleEditChange} />
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditOpen(false)}>
                            Bekor qilish
                        </Button>
                        <Button onClick={handleEdit} disabled={!editForm.name || !editForm.subject}>
                            Saqlash
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
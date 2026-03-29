/* eslint-disable react/no-unescaped-entities */
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    ClipboardList,
    Users,
    Award,
    TrendingUp,
    ArrowUpRight,
    ArrowDownRight,
    Plus,
    Eye,
} from "lucide-react"

// ── Stat cards data ───────────────────────────────────────────────────────────

const stats = [
    {
        label: "Jami testlar",
        value: "128",
        change: "+12%",
        up: true,
        icon: ClipboardList,
        desc: "O'tgan oyga nisbatan",
    },
    {
        label: "Ishtirokchilar",
        value: "2,485",
        change: "+8.2%",
        up: true,
        icon: Users,
        desc: "Faol foydalanuvchilar",
    },
    {
        label: "Sertifikatlar",
        value: "1,930",
        change: "+23%",
        up: true,
        icon: Award,
        desc: "Berilgan sertifikatlar",
    },
    {
        label: "O'rtacha ball",
        value: "74.3",
        change: "-2.1%",
        up: false,
        icon: TrendingUp,
        desc: "Barcha testlar bo'yicha",
    },
]

// ── Recent assessments ────────────────────────────────────────────────────────

const recentAssessments = [
    { name: "AI va Raqamli Texnologiyalar", participants: 245, avgScore: 78, status: "Faol" },
    { name: "Davlat Boshqaruvi Asoslari", participants: 189, avgScore: 82, status: "Faol" },
    { name: "Ma'lumotlar Tahlili (DSBA)", participants: 312, avgScore: 71, status: "Yakunlandi" },
    { name: "Loyiha Boshqaruvi", participants: 98, avgScore: 85, status: "Kutilmoqda" },
    { name: "Kiberhavfsizlik Asoslari", participants: 156, avgScore: 69, status: "Yakunlandi" },
]

// ── Top performers ────────────────────────────────────────────────────────────

const topModules = [
    { name: "Davlat Boshqaruvi", pct: 92 },
    { name: "AI Texnologiyalar", pct: 78 },
    { name: "Ma'lumotlar Tahlili", pct: 71 },
    { name: "Loyiha Boshqaruvi", pct: 85 },
]

// ── Component ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
    return (
        <div className="flex flex-col gap-6">
            {/* ── Page title ── */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Bosh sahifa</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Assessment tizimi umumiy ko'rinishi
                    </p>
                </div>
            </div>

            {/* ── Stat cards ── */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                    const Icon = stat.icon
                    return (
                        <Card key={stat.label}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">
                                    {stat.label}
                                </CardTitle>
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                                    <Icon className="h-4 w-4 text-muted-foreground" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{stat.value}</div>
                                <div className="flex items-center gap-1 mt-1">
                                    {stat.up ? (
                                        <ArrowUpRight className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                                    ) : (
                                        <ArrowDownRight className="h-3.5 w-3.5 text-red-500" />
                                    )}
                                    <span
                                        className={
                                            stat.up
                                                ? "text-xs font-medium text-green-600 dark:text-green-400"
                                                : "text-xs font-medium text-red-500"
                                        }
                                    >
                                        {stat.change}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {stat.desc}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>

            {/* ── Bottom grid ── */}
            <div className="grid gap-4 lg:grid-cols-3">
                {/* Recent assessments table */}
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-base">So'nggi testlar</CardTitle>
                            <CardDescription>Barcha faol va yakunlangan testlar</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" className="gap-1.5 text-xs">
                            <Eye className="h-3.5 w-3.5" /> Barchasini ko'rish
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="pl-6 font-semibold">Test nomi</TableHead>
                                    <TableHead className="text-right font-semibold">Ishtirokchi</TableHead>
                                    <TableHead className="text-right font-semibold">O'rt. ball</TableHead>
                                    <TableHead className="pr-6 font-semibold">Holat</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentAssessments.map((a) => (
                                    <TableRow key={a.name} className="cursor-pointer">
                                        <TableCell className="pl-6 font-medium">{a.name}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">
                                            {a.participants}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <span
                                                className={
                                                    a.avgScore >= 80
                                                        ? "text-green-600 dark:text-green-400 font-semibold"
                                                        : a.avgScore >= 70
                                                            ? "font-semibold"
                                                            : "text-red-500 font-semibold"
                                                }
                                            >
                                                {a.avgScore}
                                            </span>
                                        </TableCell>
                                        <TableCell className="pr-6">
                                            <Badge
                                                variant={
                                                    a.status === "Faol"
                                                        ? "default"
                                                        : a.status === "Yakunlandi"
                                                            ? "secondary"
                                                            : "outline"
                                                }
                                                className="text-[11px]"
                                            >
                                                {a.status}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                {/* Module performance */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Modullar samaradorligi</CardTitle>
                        <CardDescription>O'rtacha muvaffaqiyat ko'rsatkichi</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        {topModules.map((m) => (
                            <div key={m.name} className="flex flex-col gap-1.5">
                                <div className="flex justify-between text-sm">
                                    <span className="font-medium">{m.name}</span>
                                    <span className="text-muted-foreground tabular-nums">{m.pct}%</span>
                                </div>
                                <Progress value={m.pct} className="h-1.5" />
                            </div>
                        ))}

                        <div className="mt-2 rounded-lg bg-muted p-3">
                            <p className="text-xs font-medium">Umumiy ko'rsatkich</p>
                            <p className="text-2xl font-bold mt-0.5">81.5%</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Barcha modullar bo'yicha o'rtacha
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
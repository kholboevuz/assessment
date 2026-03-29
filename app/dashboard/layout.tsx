import { DashboardHeader } from "@/components/header"
import { DashboardSidebar } from "@/components/sidebar"


export default function DashboardLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <div className="flex h-screen w-full overflow-hidden bg-background">
            {/* ── Sidebar ── */}
            <DashboardSidebar />

            {/* ── Main area ── */}
            <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
                {/* ── Header ── */}
                <DashboardHeader />

                {/* ── Page content ── */}
                <main className="flex-1 overflow-y-auto">
                    <div className="p-6">{children}</div>
                </main>
            </div>
        </div>
    )
}
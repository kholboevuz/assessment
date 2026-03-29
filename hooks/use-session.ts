// hooks/use-session.ts
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

export interface SessionUser {
    _id: string
    pinfl: string
    document: string
    role: "superadmin" | "admin" | "moderator" | "participant"
    name: string
}

export function useSession() {
    const [user, setUser] = useState<SessionUser | null>(null)
    const [loading, setLoading] = useState(true)
    const router = useRouter()

    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => r.ok ? r.json() : null)
            .then((data) => { if (data?.success) setUser(data.user) })
            .catch(() => { })
            .finally(() => setLoading(false))
    }, [])

    const logout = async () => {
        await fetch("/api/auth/logout", { method: "POST" })
        setUser(null)
        router.push("/login")
        router.refresh()
    }

    const isAdmin = user ? ["superadmin", "admin", "moderator"].includes(user.role) : false
    const isSuperAdmin = user?.role === "superadmin"
    const isParticipant = user?.role === "participant"

    return { user, loading, logout, isAdmin, isSuperAdmin, isParticipant }
}
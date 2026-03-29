
import { NextRequest, NextResponse } from "next/server"
import { getSessionFromRequest } from "@/lib/session"

const PUBLIC_PATHS = ["/login", "/api/auth/login"]
const ADMIN_PREFIX = "/dashboard/admin"
const USER_PREFIX = "/dashboard/user"
const ADMIN_ROLES = ["superadmin", "admin", "moderator"]

export async function middleware(req: NextRequest) {
    const { pathname } = req.nextUrl

    // ── 1. Ildiz "/" → /login ─────────────────────────────────────────────────
    if (pathname === "/") {
        return NextResponse.redirect(new URL("/login", req.url))
    }

    // ── 2. Ochiq yo'llar — tekshiruvsiz o'tkazamiz ───────────────────────────
    if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
        // Allaqachon sessiya bor bo'lsa login sahifasiga kirib qolmassin
        if (pathname === "/login") {
            const session = await getSessionFromRequest(req)
            if (session) {
                const redirect = ADMIN_ROLES.includes(session.role)
                    ? ADMIN_PREFIX
                    : USER_PREFIX
                return NextResponse.redirect(new URL(redirect, req.url))
            }
        }
        return NextResponse.next()
    }

    // ── 3. Himoyalangan yo'llar — sessiya tekshiruvi ──────────────────────────
    const session = await getSessionFromRequest(req)

    // Sessiya yo'q → /login
    if (!session) {
        const loginUrl = new URL("/login", req.url)
        loginUrl.searchParams.set("from", pathname)
        return NextResponse.redirect(loginUrl)
    }

    // ── 4. Rol asosida ruxsat tekshiruvi ──────────────────────────────────────

    // Admin route — faqat adminlar
    if (pathname.startsWith(ADMIN_PREFIX)) {
        if (!ADMIN_ROLES.includes(session.role)) {
            // Participant admin routeiga kira olmaydi
            return NextResponse.redirect(new URL(USER_PREFIX, req.url))
        }
    }

    // User route — faqat ishtirokchilar
    if (pathname.startsWith(USER_PREFIX)) {
        if (ADMIN_ROLES.includes(session.role)) {
            // Admin user routeiga kira olmaydi
            return NextResponse.redirect(new URL(ADMIN_PREFIX, req.url))
        }
    }

    // ── 5. API himoyasi ───────────────────────────────────────────────────────
    if (pathname.startsWith("/api/")) {
        // Admin API — faqat adminlar
        if (pathname.startsWith("/api/admins") || pathname.startsWith("/api/groups")) {
            if (!ADMIN_ROLES.includes(session.role)) {
                return NextResponse.json(
                    { success: false, message: "Ruxsat yo'q" },
                    { status: 403 }
                )
            }
        }
    }

    // Request headers ga session info qo'sh (server component uchun)
    const requestHeaders = new Headers(req.headers)
    requestHeaders.set("x-session-id", session._id)
    requestHeaders.set("x-session-role", session.role)
    requestHeaders.set("x-session-pinfl", session.pinfl)

    return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
    matcher: [
        /*
         * Quyidagilardan tashqari barcha routelarni himoyalaymiz:
         * - _next/static (static fayllar)
         * - _next/image  (image optimizatsiya)
         * - favicon.ico, *.png, *.svg, *.jpg
         */
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|ico|webp)).*)",
    ],
}
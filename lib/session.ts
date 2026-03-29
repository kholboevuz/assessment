// lib/session.ts
import { SignJWT, jwtVerify } from "jose"
import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET ?? "super-secret-change-me-in-production")
const COOKIE_NAME = "auth_token"
const MAX_AGE = 60 * 60 * 24 * 3 // 3 kun (soniyada)

// ── Payload ───────────────────────────────────────────────────────────────────

export interface SessionPayload {
    _id: string
    pinfl: string
    document: string
    role: "superadmin" | "admin" | "moderator" | "participant"
    name: string
}

// ── Token yaratish ────────────────────────────────────────────────────────────

export async function createToken(payload: SessionPayload): Promise<string> {
    return new SignJWT({ ...payload })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(`${MAX_AGE}s`)
        .sign(SECRET)
}

// ── Token tekshirish ──────────────────────────────────────────────────────────

export async function verifyToken(token: string): Promise<SessionPayload | null> {
    try {
        const { payload } = await jwtVerify(token, SECRET)
        return payload as unknown as SessionPayload
    } catch {
        return null
    }
}

// ── Cookie o'rnatish (server action / route handler) ─────────────────────────

export async function setSession(payload: SessionPayload): Promise<void> {
    const token = await createToken(payload)
    const cookieStore = await cookies()

    cookieStore.set(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: MAX_AGE,
        path: "/",
    })
}

// ── Session o'qish (server component / route handler) ────────────────────────

export async function getSession(): Promise<SessionPayload | null> {
    const cookieStore = await cookies()
    const token = cookieStore.get(COOKIE_NAME)?.value
    if (!token) return null
    return verifyToken(token)
}

// ── Cookie o'chirish ──────────────────────────────────────────────────────────

export async function clearSession(): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.delete(COOKIE_NAME)
}

// ── Middleware uchun request dan token olish ──────────────────────────────────

export async function getSessionFromRequest(req: NextRequest): Promise<SessionPayload | null> {
    const token = req.cookies.get(COOKIE_NAME)?.value
    if (!token) return null
    return verifyToken(token)
}

// ── Response ga cookie qo'shish (middleware) ──────────────────────────────────

export function setSessionCookie(res: NextResponse, token: string): NextResponse {
    res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: MAX_AGE,
        path: "/",
    })
    return res
}

export function clearSessionCookie(res: NextResponse): NextResponse {
    res.cookies.delete(COOKIE_NAME)
    return res
}

export { COOKIE_NAME }
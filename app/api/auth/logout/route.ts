// app/api/auth/logout/route.ts
import { NextResponse } from "next/server"
import { COOKIE_NAME } from "@/lib/session"

export async function POST() {
    const res = NextResponse.json({ success: true, message: "Tizimdan chiqildi" })
    res.cookies.delete(COOKIE_NAME)
    return res
}
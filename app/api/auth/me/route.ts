// app/api/auth/me/route.ts
import { NextRequest, NextResponse } from "next/server"
import { getSessionFromRequest } from "@/lib/session"

export async function GET(req: NextRequest) {
    const session = await getSessionFromRequest(req)
    if (!session) {
        return NextResponse.json({ success: false, message: "Sessiya yo'q" }, { status: 401 })
    }
    return NextResponse.json({ success: true, user: session })
}
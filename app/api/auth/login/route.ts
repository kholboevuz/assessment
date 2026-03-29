// app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server"
import { connectDB } from "@/config/dbconn"
import AdminModel from "@/models/admin"
import GroupParticipantModel from "@/models/articipant"
// GroupModel ni import qilish shart — GroupParticipant.group_id ref:"Group" uchun
// Mongoose schemani oldindan ro'yxatdan o'tkazishi kerak
import "@/models/group"
import { createToken } from "@/lib/session"

const COOKIE_NAME = "auth_token"
const MAX_AGE = 60 * 60 * 24 * 3 // 3 kun

// ── POST /api/auth/login ──────────────────────────────────────────────────────
// Body: { pinfl, document }

export async function POST(req: NextRequest) {
    try {
        await connectDB()

        const body = await req.json()
        const { pinfl, document } = body

        // ── Validatsiya ───────────────────────────────────────────────────────
        if (!pinfl || !/^\d{14}$/.test(String(pinfl).trim())) {
            return NextResponse.json(
                { success: false, message: "PINFL 14 ta raqam bo'lishi kerak" },
                { status: 400 }
            )
        }
        if (!document?.trim()) {
            return NextResponse.json(
                { success: false, message: "Passport seriyasi majburiy" },
                { status: 400 }
            )
        }

        const cleanPinfl = pinfl.trim()
        const cleanDoc = document.trim().toUpperCase()

        // ── 1-qadam: Admin bazasidan qidirish ─────────────────────────────────
        const admin = await AdminModel.findOne({
            pinfl: cleanPinfl,
            document: cleanDoc,
            is_active: true,
        }).lean()

        if (admin) {
            // Admin topildi
            const token = await createToken({
                _id: String(admin._id),
                pinfl: admin.pinfl,
                document: admin.document,
                role: admin.role,
                name: admin.full_name_lat || `${admin.last_name} ${admin.first_name}`.trim(),
            })

            // last_login yangilash
            await AdminModel.findByIdAndUpdate(admin._id, { $set: { last_login: new Date() } })

            const res = NextResponse.json({
                success: true,
                role: admin.role,
                redirect: "/dashboard/admin",
                name: admin.full_name_lat,
            })

            res.cookies.set(COOKIE_NAME, token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: MAX_AGE,
                path: "/",
            })

            return res
        }

        // ── 2-qadam: Ishtirokchilar bazasidan qidirish ────────────────────────
        const participant = await GroupParticipantModel.findOne({
            pinfl: cleanPinfl,
            document: cleanDoc,
            is_active: true,
        })
            .populate("group_id", "name")
            .lean()

        if (participant) {
            const token = await createToken({
                _id: String(participant._id),
                pinfl: participant.pinfl,
                document: participant.document,
                role: "participant",
                name: participant.full_name_lat || `${participant.last_name} ${participant.first_name}`.trim(),
            })

            const res = NextResponse.json({
                success: true,
                role: "participant",
                redirect: "/dashboard/user",
                name: participant.full_name_lat,
            })

            res.cookies.set(COOKIE_NAME, token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                maxAge: MAX_AGE,
                path: "/",
            })

            return res
        }

        // ── Topilmadi ─────────────────────────────────────────────────────────
        return NextResponse.json(
            { success: false, message: "PINFL yoki passport seriyasi noto'g'ri" },
            { status: 401 }
        )

    } catch (error) {
        console.error("[POST /api/auth/login]", error)
        return NextResponse.json(
            { success: false, message: "Server xatosi" },
            { status: 500 }
        )
    }
}
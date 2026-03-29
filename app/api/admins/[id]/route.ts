// app/api/admins/[id]/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import AdminModel from "@/models/admin"

type Params = { params: Promise<{ id: string }> }

function isValidId(id: string) { return mongoose.Types.ObjectId.isValid(id) }

// ── GET /api/admins/[id] ──────────────────────────────────────────────────────

export async function GET(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params
        if (!isValidId(id)) return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })

        const doc = await AdminModel.findById(id).select("-photo_base64").lean()
        if (!doc) return NextResponse.json({ success: false, message: "Admin topilmadi" }, { status: 404 })

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[GET /api/admins/[id]]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── PUT /api/admins/[id] ──────────────────────────────────────────────────────
// Faqat rolni o'zgartirish mumkin

export async function PUT(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params
        if (!isValidId(id)) return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })

        const body = await req.json()
        const update: Record<string, unknown> = {}

        if (body.role !== undefined) {
            if (!["superadmin", "admin", "moderator"].includes(body.role)) {
                return NextResponse.json({ success: false, message: "Noto'g'ri rol" }, { status: 400 })
            }
            update.role = body.role
        }

        if (body.is_active !== undefined) {
            update.is_active = Boolean(body.is_active)
        }

        if (!Object.keys(update).length) {
            return NextResponse.json({ success: false, message: "O'zgartiriladigan maydon yo'q" }, { status: 400 })
        }

        const doc = await AdminModel.findByIdAndUpdate(
            id, { $set: update }, { new: true, runValidators: true }
        ).select("-photo_base64").lean()

        if (!doc) return NextResponse.json({ success: false, message: "Admin topilmadi" }, { status: 404 })

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[PUT /api/admins/[id]]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── DELETE /api/admins/[id] ───────────────────────────────────────────────────

export async function DELETE(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params
        if (!isValidId(id)) return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })

        const doc = await AdminModel.findByIdAndUpdate(
            id, { $set: { is_active: false } }, { new: true }
        ).lean()

        if (!doc) return NextResponse.json({ success: false, message: "Admin topilmadi" }, { status: 404 })

        return NextResponse.json({ success: true, message: "Admin o'chirildi" })
    } catch (error) {
        console.error("[DELETE /api/admins/[id]]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
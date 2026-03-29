// app/api/test-assignments/[id]/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import TestAssignmentModel from "@/models/testassignment"

type Params = { params: Promise<{ id: string }> }

function isValidId(id: string) { return mongoose.Types.ObjectId.isValid(id) }

function computeStatus(start: Date, end: Date) {
    const now = new Date()
    if (now < start) return "Kutilmoqda"
    if (now > end) return "Yakunlandi"
    return "Faol"
}

// ── GET /api/test-assignments/[id] ────────────────────────────────────────────

export async function GET(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params
        if (!isValidId(id)) return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })

        const doc = await TestAssignmentModel.findById(id)
            .populate("group_id", "name subject")
            .lean()

        if (!doc) return NextResponse.json({ success: false, message: "Topilmadi" }, { status: 404 })
        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[GET test-assignment]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── PUT /api/test-assignments/[id] ────────────────────────────────────────────

export async function PUT(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params
        if (!isValidId(id)) return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })

        const body = await req.json()
        const update: Record<string, unknown> = {}

        if (body.name !== undefined) {
            if (!body.name.trim()) return NextResponse.json({ success: false, message: "Nom bo'sh bo'lishi mumkin emas" }, { status: 400 })
            update.name = body.name.trim()
        }
        if (body.start_datetime !== undefined) {
            const d = new Date(body.start_datetime)
            if (isNaN(d.getTime())) return NextResponse.json({ success: false, message: "Boshlanish vaqti noto'g'ri" }, { status: 400 })
            update.start_datetime = d
        }
        if (body.end_datetime !== undefined) {
            const d = new Date(body.end_datetime)
            if (isNaN(d.getTime())) return NextResponse.json({ success: false, message: "Tugash vaqti noto'g'ri" }, { status: 400 })
            update.end_datetime = d
        }
        if (body.status !== undefined) {
            if (!["Kutilmoqda", "Faol", "Yakunlandi", "Bekor qilingan"].includes(body.status)) {
                return NextResponse.json({ success: false, message: "Noto'g'ri status" }, { status: 400 })
            }
            update.status = body.status
        }

        // Vaqt ikkalasi yangilansa — statusni qayta hisobla
        if (update.start_datetime && update.end_datetime) {
            update.status = computeStatus(update.start_datetime as Date, update.end_datetime as Date)
        }

        if (!Object.keys(update).length) {
            return NextResponse.json({ success: false, message: "O'zgartiriladigan maydon yo'q" }, { status: 400 })
        }

        const doc = await TestAssignmentModel.findByIdAndUpdate(
            id, { $set: update }, { new: true, runValidators: true }
        ).populate("group_id", "name subject").lean()

        if (!doc) return NextResponse.json({ success: false, message: "Topilmadi" }, { status: 404 })
        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[PUT test-assignment]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── DELETE /api/test-assignments/[id] ─────────────────────────────────────────

export async function DELETE(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params
        if (!isValidId(id)) return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })

        const doc = await TestAssignmentModel.findByIdAndUpdate(
            id, { $set: { is_active: false, status: "Bekor qilingan" } }, { new: true }
        ).lean()

        if (!doc) return NextResponse.json({ success: false, message: "Topilmadi" }, { status: 404 })
        return NextResponse.json({ success: true, message: "Test biriktirilishi bekor qilindi" })
    } catch (error) {
        console.error("[DELETE test-assignment]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
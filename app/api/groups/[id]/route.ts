import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import GroupModel from "@/models/group"

type Params = { params: Promise<{ id: string }> }

function isValidId(id: string) {
    return mongoose.Types.ObjectId.isValid(id)
}

export async function GET(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!isValidId(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const doc = await GroupModel.findById(id).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Guruh topilmadi" }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[GET /api/groups/[id]]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── PUT /api/groups/[id] ──────────────────────────────────────────────────────

export async function PUT(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!isValidId(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const body = await req.json()
        const { name, description, subject, studentsCount, startDate, endDate, status } = body

        const update: Record<string, unknown> = {}

        if (name !== undefined) {
            if (!String(name).trim()) {
                return NextResponse.json({ success: false, message: "Guruh nomi bo'sh bo'lishi mumkin emas" }, { status: 400 })
            }
            // Duplicate check (o'zidan boshqa)
            const exists = await GroupModel.findOne({
                name: String(name).trim(),
                is_active: true,
                _id: { $ne: id },
            })
            if (exists) {
                return NextResponse.json(
                    { success: false, message: `"${name}" nomli guruh allaqachon mavjud` },
                    { status: 409 }
                )
            }
            update.name = String(name).trim()
        }

        if (description !== undefined) update.description = String(description).trim()
        if (subject !== undefined) {
            if (!String(subject).trim()) {
                return NextResponse.json({ success: false, message: "Fan majburiy" }, { status: 400 })
            }
            update.subject = String(subject).trim()
        }
        if (studentsCount !== undefined) update.studentsCount = Number(studentsCount) || 0
        if (startDate !== undefined) update.startDate = startDate
        if (endDate !== undefined) update.endDate = endDate
        if (status !== undefined) {
            if (!["Faol", "Kutilmoqda", "Yakunlandi"].includes(status)) {
                return NextResponse.json({ success: false, message: "Noto'g'ri holat" }, { status: 400 })
            }
            update.status = status
        }

        if (Object.keys(update).length === 0) {
            return NextResponse.json({ success: false, message: "O'zgartiriladigan maydon yo'q" }, { status: 400 })
        }

        const doc = await GroupModel.findByIdAndUpdate(
            id,
            { $set: update },
            { new: true, runValidators: true }
        ).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Guruh topilmadi" }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[PUT /api/groups/[id]]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── DELETE /api/groups/[id] ───────────────────────────────────────────────────

export async function DELETE(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!isValidId(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        // Soft delete
        const doc = await GroupModel.findByIdAndUpdate(
            id,
            { $set: { is_active: false } },
            { new: true }
        ).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Guruh topilmadi" }, { status: 404 })
        }

        return NextResponse.json({ success: true, message: "Guruh muvaffaqiyatli o'chirildi" })
    } catch (error) {
        console.error("[DELETE /api/groups/[id]]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
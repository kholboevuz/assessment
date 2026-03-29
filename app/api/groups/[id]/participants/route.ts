// app/api/groups/[id]/participants/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"

import { fetchIIPPassport, buildFullNames } from "@/lib/iip-passport"
import GroupParticipantModel from "@/models/articipant"
import GroupModel from "@/models/group"

type Params = { params: Promise<{ id: string }> }

// ── GET /api/groups/[id]/participants ─────────────────────────────────────────
// ?page=1  &limit=20  &search=...

export async function GET(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const { searchParams } = req.nextUrl
        const search = searchParams.get("search") ?? ""
        const page = Math.max(1, Number(searchParams.get("page")) || 1)
        const limit = Math.min(100, Number(searchParams.get("limit")) || 20)
        const skip = (page - 1) * limit

        const filter: Record<string, unknown> = {
            group_id: new mongoose.Types.ObjectId(id),
            is_active: true,
        }

        if (search) {
            filter.$or = [
                { pinfl: { $regex: search, $options: "i" } },
                { full_name_lat: { $regex: search, $options: "i" } },
                { full_name_cyr: { $regex: search, $options: "i" } },
                { document: { $regex: search, $options: "i" } },
            ]
        }

        const [data, total] = await Promise.all([
            GroupParticipantModel
                .find(filter)
                // Foto ni ro'yxatga bermay, alohida olish uchun
                .select("-photo_base64")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            GroupParticipantModel.countDocuments(filter),
        ])

        return NextResponse.json({
            success: true,
            data,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        })
    } catch (error) {
        console.error("[GET participants]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── POST /api/groups/[id]/participants ────────────────────────────────────────
// Body: { pinfl, document, birth_date }
// IIP API dan ma'lumot olib, saqlaymiz

export async function POST(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        // Guruh mavjudmi?
        const group = await GroupModel.findById(id)
        if (!group) {
            return NextResponse.json({ success: false, message: "Guruh topilmadi" }, { status: 404 })
        }

        const body = await req.json()
        const { pinfl, document, birth_date } = body

        // ── Validatsiya ───────────────────────────────────────────────────────
        if (!pinfl || !/^\d{14}$/.test(String(pinfl).trim())) {
            return NextResponse.json({ success: false, message: "PINFL 14 ta raqam bo'lishi kerak" }, { status: 400 })
        }
        if (!document?.trim()) {
            return NextResponse.json({ success: false, message: "Passport seriyasi majburiy" }, { status: 400 })
        }
        if (!birth_date || !/^\d{4}-\d{2}-\d{2}$/.test(birth_date)) {
            return NextResponse.json({ success: false, message: "Tug'ilgan sana YYYY-MM-DD formatida bo'lishi kerak" }, { status: 400 })
        }

        // ── Duplicate check ───────────────────────────────────────────────────
        const exists = await GroupParticipantModel.findOne({
            group_id: id,
            pinfl: pinfl.trim(),
            is_active: true,
        })
        if (exists) {
            return NextResponse.json(
                { success: false, message: "Bu ishtirokchi guruhda allaqachon mavjud" },
                { status: 409 }
            )
        }

        // ── IIP API dan ma'lumot olish ────────────────────────────────────────
        const iipResult = await fetchIIPPassport(pinfl.trim(), document.trim().toUpperCase(), birth_date)

        if (!iipResult.success || !iipResult.data) {
            return NextResponse.json(
                { success: false, message: iipResult.message ?? "IIP API xatosi" },
                { status: 422 }
            )
        }

        const { profile, photo } = iipResult.data
        const { full_name_lat, full_name_cyr } = buildFullNames(profile)

        // ── Saqlash ───────────────────────────────────────────────────────────
        const doc = await GroupParticipantModel.create({
            group_id: id,
            pinfl: pinfl.trim(),
            document: document.trim().toUpperCase(),
            birth_date,
            full_name_lat,
            full_name_cyr,
            first_name: profile.namelat,
            last_name: profile.surnamelat,
            middle_name: profile.patronymlat,
            birth_place: profile.birthplace,
            nationality: profile.nationality,
            sex: profile.sex,
            photo_base64: photo?.base64 ?? "",
        })

        // studentsCount ni oshir
        await GroupModel.findByIdAndUpdate(id, { $inc: { studentsCount: 1 } })

        return NextResponse.json({ success: true, data: doc }, { status: 201 })
    } catch (error) {
        console.error("[POST participant]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
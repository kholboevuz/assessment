// app/api/admins/route.ts
import { NextRequest, NextResponse } from "next/server"
import { connectDB } from "@/config/dbconn"
import AdminModel from "@/models/admin"
import { fetchIIPPassport, buildFullNames } from "@/lib/iip-passport"

// ── GET /api/admins ───────────────────────────────────────────────────────────
// ?search=  &role=  &page=1  &limit=20

export async function GET(req: NextRequest) {
    try {
        await connectDB()

        const { searchParams } = req.nextUrl
        const search = searchParams.get("search") ?? ""
        const role = searchParams.get("role") ?? ""
        const page = Math.max(1, Number(searchParams.get("page")) || 1)
        const limit = Math.min(50, Number(searchParams.get("limit")) || 20)
        const skip = (page - 1) * limit

        const filter: Record<string, unknown> = { is_active: true }

        if (role && ["superadmin", "admin", "moderator"].includes(role)) {
            filter.role = role
        }

        if (search) {
            filter.$or = [
                { pinfl: { $regex: search, $options: "i" } },
                { document: { $regex: search, $options: "i" } },
                { full_name_lat: { $regex: search, $options: "i" } },
                { full_name_cyr: { $regex: search, $options: "i" } },
            ]
        }

        const [data, total, superCount, adminCount, modCount] = await Promise.all([
            AdminModel
                .find(filter)
                .select("-photo_base64")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            AdminModel.countDocuments(filter),
            AdminModel.countDocuments({ is_active: true, role: "superadmin" }),
            AdminModel.countDocuments({ is_active: true, role: "admin" }),
            AdminModel.countDocuments({ is_active: true, role: "moderator" }),
        ])

        return NextResponse.json({
            success: true,
            data,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
            stats: {
                total: superCount + adminCount + modCount,
                superadmin: superCount,
                admin: adminCount,
                moderator: modCount,
            },
        })
    } catch (error) {
        console.error("[GET /api/admins]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── POST /api/admins ──────────────────────────────────────────────────────────
// Body: { pinfl, document, birth_date, role }

export async function POST(req: NextRequest) {
    try {
        await connectDB()

        const body = await req.json()
        const { pinfl, document, birth_date, role } = body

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

        const validRoles = ["superadmin", "admin", "moderator"]
        if (role && !validRoles.includes(role)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri rol" }, { status: 400 })
        }

        // ── Duplicate check ───────────────────────────────────────────────────
        const exists = await AdminModel.findOne({ pinfl: pinfl.trim() })
        if (exists) {
            return NextResponse.json(
                { success: false, message: "Bu PINFL bilan admin allaqachon mavjud" },
                { status: 409 }
            )
        }

        // ── IIP API ───────────────────────────────────────────────────────────
        const iip = await fetchIIPPassport(pinfl.trim(), document.trim().toUpperCase(), birth_date)
        if (!iip.success || !iip.data) {
            return NextResponse.json(
                { success: false, message: iip.message ?? "IIP tizimidan ma'lumot olinmadi" },
                { status: 422 }
            )
        }

        const { profile, photo } = iip.data
        const { full_name_lat, full_name_cyr } = buildFullNames(profile)

        const doc = await AdminModel.create({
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
            role: role ?? "admin",
        })

        // foto ni response da bermay
        const { photo_base64: _, ...safeDoc } = doc.toObject()
        return NextResponse.json({ success: true, data: safeDoc }, { status: 201 })

    } catch (error) {
        console.error("[POST /api/admins]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
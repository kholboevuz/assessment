// app/api/groups/[id]/participants/upload/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"

import { fetchIIPPassport, buildFullNames } from "@/lib/iip-passport"
import { parseParticipantsExcel } from "@/lib/parse-participants-excel"
import GroupParticipantModel from "@/models/articipant"
import GroupModel from "@/models/group"

type Params = { params: Promise<{ id: string }> }

// ── POST /api/groups/[id]/participants/upload ─────────────────────────────────
// FormData: file (.xlsx)
// Excel: pinfl | document | birth_date
// Har bir qator uchun IIP API ga so'rov yuboriladi

export async function POST(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const group = await GroupModel.findById(id)
        if (!group) {
            return NextResponse.json({ success: false, message: "Guruh topilmadi" }, { status: 404 })
        }

        const formData = await req.formData()
        const file = formData.get("file") as File | null

        if (!file) {
            return NextResponse.json({ success: false, message: "Fayl topilmadi" }, { status: 400 })
        }

        const ext = file.name.split(".").pop()?.toLowerCase()
        if (!["xlsx", "xls"].includes(ext ?? "")) {
            return NextResponse.json({ success: false, message: "Faqat .xlsx yoki .xls fayl" }, { status: 400 })
        }

        // ── Parse Excel ───────────────────────────────────────────────────────
        const buffer = Buffer.from(await file.arrayBuffer())
        const parsed = parseParticipantsExcel(buffer)

        if (!parsed.success || parsed.items.length === 0) {
            return NextResponse.json({
                success: false,
                message: "Yaroqli ishtirokchilar topilmadi",
                errors: parsed.errors,
                parsed: { totalRows: parsed.totalRows, validCount: parsed.validCount },
            }, { status: 422 })
        }

        // ── Mavjud PINFL larni olish (duplicate skip uchun) ───────────────────
        const existingPinfls = new Set(
            (await GroupParticipantModel.find({ group_id: id, is_active: true }).select("pinfl").lean())
                .map((p) => p.pinfl)
        )

        // ── IIP API — parallel (max 3 ta bir vaqtda) ─────────────────────────
        const errors: string[] = [...parsed.errors]
        const toInsert: object[] = []
        let addedCount = 0
        let skippedCount = 0

        // Concurrency limiter
        const CONCURRENCY = 3
        const chunks: typeof parsed.items[] = []
        for (let i = 0; i < parsed.items.length; i += CONCURRENCY) {
            chunks.push(parsed.items.slice(i, i + CONCURRENCY))
        }

        for (const chunk of chunks) {
            const results = await Promise.allSettled(
                chunk.map(async (item) => {
                    if (existingPinfls.has(item.pinfl)) {
                        skippedCount++
                        errors.push(`PINFL ${item.pinfl}: guruhda allaqachon mavjud — o'tkazib yuborildi`)
                        return
                    }

                    const iip = await fetchIIPPassport(item.pinfl, item.document, item.birth_date)
                    if (!iip.success || !iip.data) {
                        errors.push(`PINFL ${item.pinfl}: IIP xatosi — ${iip.message}`)
                        return
                    }

                    const { profile, photo } = iip.data
                    const { full_name_lat, full_name_cyr } = buildFullNames(profile)

                    toInsert.push({
                        group_id: new mongoose.Types.ObjectId(id),
                        pinfl: item.pinfl,
                        document: item.document,
                        birth_date: item.birth_date,
                        full_name_lat,
                        full_name_cyr,
                        first_name: profile.namelat,
                        last_name: profile.surnamelat,
                        middle_name: profile.patronymlat,
                        birth_place: profile.birthplace,
                        nationality: profile.nationality,
                        sex: profile.sex,
                        photo_base64: photo?.base64 ?? "",
                        is_active: true,
                    })
                    addedCount++
                })
            )

            // Rejected promise larni ham error ga qo'sh
            results.forEach((r, ri) => {
                if (r.status === "rejected") {
                    errors.push(`Qator ${ri + 1}: ${r.reason?.message ?? "Noma'lum xato"}`)
                }
            })
        }

        // ── Bulk insert ───────────────────────────────────────────────────────
        if (toInsert.length > 0) {
            await GroupParticipantModel.insertMany(toInsert, { ordered: false })
            await GroupModel.findByIdAndUpdate(id, { $inc: { studentsCount: addedCount } })
        }

        return NextResponse.json({
            success: addedCount > 0,
            message: addedCount > 0
                ? `${addedCount} ta ishtirokchi muvaffaqiyatli qo'shildi`
                : "Hech qanday ishtirokchi qo'shilmadi",
            result: {
                totalRows: parsed.totalRows,
                validParsed: parsed.validCount,
                added: addedCount,
                skipped: skippedCount,
                failed: parsed.validCount - addedCount - skippedCount,
            },
            errors,
        }, { status: 201 })

    } catch (error) {
        console.error("[POST upload participants]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
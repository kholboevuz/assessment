import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import SituationQuestionModel, { SituationType } from "@/models/question-situation"
import QuestionBlanksModel from "@/models/questions-blanks"
import { parseSituationExcel } from "@/lib/parse-situation-excel"

type Params = { params: Promise<{ id: string }> }


export async function POST(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const blank = await QuestionBlanksModel.findById(id)
        if (!blank) {
            return NextResponse.json({ success: false, message: "Test blanki topilmadi" }, { status: 404 })
        }

        const formData = await req.formData()
        const file = formData.get("file") as File | null
        const situationType = formData.get("type") as string | null

        if (!file) {
            return NextResponse.json({ success: false, message: "Fayl topilmadi" }, { status: 400 })
        }

        const validTypes: SituationType[] = ["kompetensiya_1", "kompetensiya_2"]
        if (!situationType || !validTypes.includes(situationType as SituationType)) {
            return NextResponse.json(
                { success: false, message: "type majburiy: kompetensiya_1 | kompetensiya_2" },
                { status: 400 }
            )
        }

        const ext = file.name.split(".").pop()?.toLowerCase()
        if (!["xlsx", "xls"].includes(ext ?? "")) {
            return NextResponse.json(
                { success: false, message: "Faqat .xlsx yoki .xls fayl" },
                { status: 400 }
            )
        }

        // ── Parse ─────────────────────────────────────────────────────────────
        const buffer = Buffer.from(await file.arrayBuffer())
        const result = parseSituationExcel(buffer)

        if (!result.success || result.situations.length === 0) {
            return NextResponse.json({
                success: false,
                message: "Yaroqli vaziyat topilmadi",
                errors: result.errors,
                parsed: { totalRows: result.totalRows, validCount: result.validCount },
            }, { status: 422 })
        }

        // ── Order index ───────────────────────────────────────────────────────
        const existingCount = await SituationQuestionModel.countDocuments({
            question_blank_id: id,
            situation_type: situationType,
        })

        // ── Bulk insert ───────────────────────────────────────────────────────
        const docs = result.situations.map((s, i) => ({
            question_blank_id: new mongoose.Types.ObjectId(id),
            situation_type: situationType as SituationType,
            vaziyat_text: s.vaziyat_text,
            sub_questions: s.sub_questions,
            answer_scores: s.answer_scores,
            order_index: existingCount + i,
            is_active: true,
        }))

        await SituationQuestionModel.insertMany(docs, { ordered: false })

        // Jami sub-savollar soni
        const totalSubQ = result.situations.reduce((s, sit) => s + sit.sub_questions.length, 0)
        await QuestionBlanksModel.findByIdAndUpdate(id, {
            $inc: { question_count: totalSubQ },
        })

        return NextResponse.json({
            success: true,
            message: `${result.validCount} ta vaziyat (${totalSubQ} ta sub-savol) muvaffaqiyatli yuklandi`,
            parsed: {
                totalRows: result.totalRows,
                validCount: result.validCount,
                totalSubQ,
            },
            errors: result.errors,
        }, { status: 201 })

    } catch (error) {
        console.error("[POST upload situation-questions]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
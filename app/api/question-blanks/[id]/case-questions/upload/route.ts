import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"

import QuestionBlanksModel from "@/models/questions-blanks"
import { parseCaseExcel } from "@/lib/parse-case-excel"
import CaseQuestionModel, { CaseType } from "@/models/question-case"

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
        const caseType = formData.get("type") as string | null

        if (!file) {
            return NextResponse.json({ success: false, message: "Fayl topilmadi" }, { status: 400 })
        }

        const validTypes: CaseType[] = ["kompetensiya", "vaziyat"]
        if (!caseType || !validTypes.includes(caseType as CaseType)) {
            return NextResponse.json(
                { success: false, message: "type majburiy: kompetensiya | vaziyat" },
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
        const result = parseCaseExcel(buffer)

        if (!result.success || result.cases.length === 0) {
            return NextResponse.json({
                success: false,
                message: "Yaroqli keys topilmadi",
                errors: result.errors,
                parsed: { totalRows: result.totalRows, validCount: result.validCount },
            }, { status: 422 })
        }

        // ── Order index ───────────────────────────────────────────────────────
        const existingCount = await CaseQuestionModel.countDocuments({
            question_blank_id: id,
            case_type: caseType,
        })

        // ── Bulk insert ───────────────────────────────────────────────────────
        const docs = result.cases.map((c, i) => ({
            question_blank_id: new mongoose.Types.ObjectId(id),
            case_type: caseType as CaseType,
            keys_text: c.keys_text,
            questions: c.questions,
            answer_scores: c.answer_scores,
            order_index: existingCount + i,
            is_active: true,
        }))

        await CaseQuestionModel.insertMany(docs, { ordered: false })

        // ── question_count yangilash ───────────────────────────────────────────
        // Jami savollar = har keys ichidagi questions.length yig'indisi
        const totalQCount = result.cases.reduce((s, c) => s + c.questions.length, 0)
        await QuestionBlanksModel.findByIdAndUpdate(id, {
            $inc: { question_count: totalQCount },
        })

        return NextResponse.json({
            success: true,
            message: `${result.validCount} ta keys (${totalQCount} ta savol) muvaffaqiyatli yuklandi`,
            parsed: {
                totalRows: result.totalRows,
                validCount: result.validCount,
                totalQCount,
            },
            errors: result.errors,
        }, { status: 201 })

    } catch (error) {
        console.error("[POST upload case-questions]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
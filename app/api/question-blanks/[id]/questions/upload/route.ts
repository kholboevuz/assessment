
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/dbconn";

import QuestionBlanksModel from "@/models/questions-blanks";
import { parseQuestionsExcel } from "@/lib/parse-questions-excel";
import QuestionModel from "@/models/question-models";

type Params = { params: Promise<{ id: string }> };


export async function POST(req: NextRequest, { params }: Params) {
    try {
        await connectDB();
        const { id } = await params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 });
        }

        const blank = await QuestionBlanksModel.findById(id);
        if (!blank) {
            return NextResponse.json({ success: false, message: "Test blanki topilmadi" }, { status: 404 });
        }

        const formData = await req.formData();
        const file = formData.get("file") as File | null;

        if (!file) {
            return NextResponse.json({ success: false, message: "Fayl topilmadi" }, { status: 400 });
        }

        const ext = file.name.split(".").pop()?.toLowerCase();
        if (!["xlsx", "xls"].includes(ext ?? "")) {
            return NextResponse.json(
                { success: false, message: "Faqat .xlsx yoki .xls fayl qabul qilinadi" },
                { status: 400 }
            );
        }

        // Buffer
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Parse Excel
        const result = parseQuestionsExcel(buffer);

        if (!result.success || result.questions.length === 0) {
            return NextResponse.json({
                success: false,
                message: "Yaroqli savollar topilmadi",
                errors: result.errors,
                parsed: { total: result.total, valid: result.valid },
            }, { status: 422 });
        }

        // Mavjud savollar sonini topib order_index uchun
        const existingCount = await QuestionModel.countDocuments({ question_blank_id: id });

        // Bulk insert
        const docs = result.questions.map((q, i) => ({
            question_blank_id: new mongoose.Types.ObjectId(id),
            question_text: q.question_text,
            answers: q.answers,
            order_index: existingCount + i,
            is_active: true,
        }));

        await QuestionModel.insertMany(docs, { ordered: false });

        // question_count yangilash
        await QuestionBlanksModel.findByIdAndUpdate(id, {
            $inc: { question_count: result.questions.length },
        });

        return NextResponse.json({
            success: true,
            message: `${result.questions.length} ta savol muvaffaqiyatli yuklandi`,
            parsed: { total: result.total, valid: result.valid },
            errors: result.errors,
        }, { status: 201 });
    } catch (error) {
        console.error("[POST upload questions]", error);
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 });
    }
}
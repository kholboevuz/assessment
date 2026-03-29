
import { NextRequest, NextResponse } from "next/server";
import QuestionBlanksModel from '@/models/questions-blanks';
import { connectDB } from "@/config/dbconn";

export async function GET(req: NextRequest) {
    try {
        await connectDB();

        const { searchParams } = req.nextUrl;
        const type = searchParams.get("type");
        const is_active = searchParams.get("is_active");
        const search = searchParams.get("search");
        const page = Math.max(1, Number(searchParams.get("page")) || 1);
        const limit = Math.min(100, Number(searchParams.get("limit")) || 20);
        const skip = (page - 1) * limit;

        const filter: Record<string, unknown> = {};

        if (type) filter.question_type = type;
        if (is_active) filter.is_active = is_active === "true";
        if (search) {
            filter.$or = [
                { question_name: { $regex: search, $options: "i" } },
                { question_description: { $regex: search, $options: "i" } },
            ];
        }

        const [data, total] = await Promise.all([
            QuestionBlanksModel
                .find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            QuestionBlanksModel.countDocuments(filter),
        ]);

        return NextResponse.json({
            success: true,
            data,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("[GET /api/question-blanks]", error);
        return NextResponse.json(
            { success: false, message: "Server xatosi" },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        await connectDB();

        const body = await req.json();
        const { question_name, question_description, question_type, created_by } = body;

        if (!question_name?.trim()) {
            return NextResponse.json(
                { success: false, message: "Test nomi majburiy" },
                { status: 400 }
            );
        }

        const validTypes = ["oddiy", "keysli", "keysli-vaziyat"];
        if (!validTypes.includes(question_type)) {
            return NextResponse.json(
                { success: false, message: "Noto'g'ri test turi" },
                { status: 400 }
            );
        }

        const doc = await QuestionBlanksModel.create({
            question_name: question_name.trim(),
            question_description: question_description?.trim() ?? "",
            question_type,
            created_by: created_by ?? undefined,
        });

        return NextResponse.json(
            { success: true, data: doc },
            { status: 201 }
        );
    } catch (error) {
        console.error("[POST /api/question-blanks]", error);
        return NextResponse.json(
            { success: false, message: "Server xatosi" },
            { status: 500 }
        );
    }
}
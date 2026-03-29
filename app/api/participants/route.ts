
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import GroupParticipantModel from "@/models/articipant"
import GroupModel from "@/models/group"


export async function GET(req: NextRequest) {
    try {
        await connectDB()

        const { searchParams } = req.nextUrl
        const search = searchParams.get("search") ?? ""
        const group_id = searchParams.get("group_id") ?? ""
        const sex = searchParams.get("sex") ?? ""
        const page = Math.max(1, Number(searchParams.get("page")) || 1)
        const limit = Math.min(100, Number(searchParams.get("limit")) || 20)
        const skip = (page - 1) * limit

        // ── Filter ────────────────────────────────────────────────────────────
        const filter: Record<string, unknown> = { is_active: true }

        if (group_id && mongoose.Types.ObjectId.isValid(group_id)) {
            filter.group_id = new mongoose.Types.ObjectId(group_id)
        }

        if (sex === "1" || sex === "2") {
            filter.sex = Number(sex)
        }

        if (search) {
            filter.$or = [
                { pinfl: { $regex: search, $options: "i" } },
                { document: { $regex: search, $options: "i" } },
                { full_name_lat: { $regex: search, $options: "i" } },
                { full_name_cyr: { $regex: search, $options: "i" } },
            ]
        }

        // ── Query ─────────────────────────────────────────────────────────────
        const [data, total, erkakCount, ayolCount, allGroups] = await Promise.all([
            GroupParticipantModel
                .find(filter)
                .select("-photo_base64")            // rasmni berma — og'ir
                .populate("group_id", "name subject") // guruh nomini biriktir
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            GroupParticipantModel.countDocuments(filter),
            GroupParticipantModel.countDocuments({ ...filter, sex: 1 }),
            GroupParticipantModel.countDocuments({ ...filter, sex: 2 }),
            // Filter uchun guruhlar ro'yxati
            GroupModel.find({ is_active: true }).select("_id name").sort({ name: 1 }).lean(),
        ])

        return NextResponse.json({
            success: true,
            data,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
            stats: { total, erkak: erkakCount, ayol: ayolCount },
            groups: allGroups,
        })
    } catch (error) {
        console.error("[GET /api/participants]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
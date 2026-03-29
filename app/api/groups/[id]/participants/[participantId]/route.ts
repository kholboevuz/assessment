// app/api/groups/[id]/participants/[participantId]/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import GroupParticipantModel from "@/models/articipant";
import GroupModel from "@/models/group";


type Params = { params: Promise<{ id: string; participantId: string }> }

// ── GET /api/groups/[id]/participants/[participantId] (foto bilan) ─────────────

export async function GET(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id, participantId } = await params

        if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(participantId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const doc = await GroupParticipantModel.findOne({
            _id: participantId,
            group_id: id,
        }).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Ishtirokchi topilmadi" }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[GET participant]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── DELETE /api/groups/[id]/participants/[participantId] ──────────────────────

export async function DELETE(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id, participantId } = await params

        if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(participantId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const doc = await GroupParticipantModel.findOneAndUpdate(
            { _id: participantId, group_id: id },
            { $set: { is_active: false } },
            { new: true }
        ).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Ishtirokchi topilmadi" }, { status: 404 })
        }

        await GroupModel.findByIdAndUpdate(id, { $inc: { studentsCount: -1 } })

        return NextResponse.json({ success: true, message: "Ishtirokchi guruhdan chiqarildi" })
    } catch (error) {
        console.error("[DELETE participant]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}
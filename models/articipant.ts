import mongoose, { Schema, Document, Model } from "mongoose"

export interface IGroupParticipant extends Document {
    group_id: mongoose.Types.ObjectId
    pinfl: string
    document: string
    birth_date: string
    full_name_lat: string
    full_name_cyr: string
    first_name: string
    last_name: string
    middle_name: string
    birth_place: string
    nationality: string
    sex: number
    photo_base64: string
    is_active: boolean
    createdAt: Date
    updatedAt: Date
}

const GroupParticipantSchema = new Schema<IGroupParticipant>(
    {
        group_id: {
            type: Schema.Types.ObjectId,
            ref: "Group",
            required: [true, "Guruh ID majburiy"],
            index: true,
        },
        pinfl: {
            type: String,
            required: [true, "PINFL majburiy"],
            trim: true,
            match: [/^\d{14}$/, "PINFL 14 ta raqamdan iborat bo'lishi kerak"],
        },
        document: {
            type: String,
            required: [true, "Passport seriyasi majburiy"],
            trim: true,
            uppercase: true,
        },
        birth_date: {
            type: String,
            required: [true, "Tug'ilgan sana majburiy"],
        },
        full_name_lat: { type: String, default: "" },
        full_name_cyr: { type: String, default: "" },
        first_name: { type: String, default: "" },
        last_name: { type: String, default: "" },
        middle_name: { type: String, default: "" },
        birth_place: { type: String, default: "" },
        nationality: { type: String, default: "" },
        sex: { type: Number, default: 1 },
        photo_base64: { type: String, default: "" },
        is_active: { type: Boolean, default: true },
    },
    { timestamps: true, versionKey: false }
)

GroupParticipantSchema.index({ group_id: 1, pinfl: 1 }, { unique: true })
GroupParticipantSchema.index({ group_id: 1, is_active: 1 })

const GroupParticipantModel: Model<IGroupParticipant> =
    mongoose.models.GroupParticipant ||
    mongoose.model<IGroupParticipant>("GroupParticipant", GroupParticipantSchema)

export default GroupParticipantModel
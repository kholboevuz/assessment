import mongoose, { Schema, Document, Model } from "mongoose"

export type GroupStatus = "Faol" | "Kutilmoqda" | "Yakunlandi"

export interface IGroup extends Document {
    name: string
    description: string
    subject: string
    studentsCount: number
    startDate: string
    endDate: string
    status: GroupStatus
    is_active: boolean
    createdAt: Date
    updatedAt: Date
}

const GroupSchema = new Schema<IGroup>(
    {
        name: {
            type: String,
            required: [true, "Guruh nomi majburiy"],
            trim: true,
            maxlength: [100, "Guruh nomi 100 ta belgidan oshmasligi kerak"],
        },
        description: {
            type: String,
            trim: true,
            default: "",
        },
        subject: {
            type: String,
            required: [true, "Fan / Kurs majburiy"],
            trim: true,
        },
        studentsCount: {
            type: Number,
            default: 0,
            min: [0, "Talabalar soni manfiy bo'lishi mumkin emas"],
        },
        startDate: {
            type: String,
            default: "",
        },
        endDate: {
            type: String,
            default: "",
        },
        status: {
            type: String,
            enum: {
                values: ["Faol", "Kutilmoqda", "Yakunlandi"],
                message: "Noto'g'ri holat: {VALUE}",
            },
            default: "Faol",
        },
        is_active: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true, versionKey: false }
)

GroupSchema.index({ status: 1 })
GroupSchema.index({ createdAt: -1 })
GroupSchema.index({ name: "text", subject: "text" })

const GroupModel: Model<IGroup> =
    mongoose.models.Group ||
    mongoose.model<IGroup>("Group", GroupSchema)

export default GroupModel
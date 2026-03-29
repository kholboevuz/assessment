import mongoose, { Schema, Document, Model } from "mongoose"

export type AdminRole = "superadmin" | "admin" | "moderator"

export interface IAdmin extends Document {
    pinfl: string
    document: string
    full_name_lat: string
    full_name_cyr: string
    first_name: string
    last_name: string
    middle_name: string
    birth_date: string
    birth_place: string
    nationality: string
    sex: number
    photo_base64: string
    role: AdminRole
    is_active: boolean
    last_login?: Date
    createdAt: Date
    updatedAt: Date
}

const AdminSchema = new Schema<IAdmin>(
    {
        pinfl: {
            type: String,
            required: [true, "PINFL majburiy"],
            trim: true,
            match: [/^\d{14}$/, "PINFL 14 ta raqam bo'lishi kerak"],
        },
        document: {
            type: String,
            required: [true, "Passport seriyasi majburiy"],
            trim: true,
            uppercase: true,
        },
        full_name_lat: { type: String, default: "", trim: true },
        full_name_cyr: { type: String, default: "", trim: true },
        first_name: { type: String, default: "", trim: true },
        last_name: { type: String, default: "", trim: true },
        middle_name: { type: String, default: "", trim: true },
        birth_date: { type: String, default: "" },
        birth_place: { type: String, default: "" },
        nationality: { type: String, default: "" },
        sex: { type: Number, default: 1 },
        photo_base64: { type: String, default: "" },
        role: {
            type: String,
            enum: ["superadmin", "admin", "moderator"],
            default: "admin",
        },
        is_active: { type: Boolean, default: true },
        last_login: { type: Date },
    },
    { timestamps: true, versionKey: false }
)

AdminSchema.index({ pinfl: 1 }, { unique: true, background: true })
AdminSchema.index({ is_active: 1, role: 1 })

const AdminModel: Model<IAdmin> =
    mongoose.models.Admin ||
    mongoose.model<IAdmin>("Admin", AdminSchema)

export default AdminModel
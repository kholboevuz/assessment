

const IIP_BASE_URL = "https://iip.dsba.uz/api/iip/passport/refresh"
const IIP_TOKEN = process.env.IIP_API_TOKEN

// ── Types ─────────────────────────────────────────────────────────────────────

export interface IIPProfile {
    surnamelat: string
    namelat: string
    patronymlat: string
    surnamecyr: string
    namecyr: string
    patronymcyr: string
    engsurname: string
    engname: string
    birth_date: string
    birthplace: string
    birthcountry: string
    livestatus: number
    nationality: string
    sex: number
}

export interface IIPDocument {
    document: string
    type: string
    docgiveplace: string
    datebegin: string
    dateend: string | null
    status: number
}

export interface IIPResponse {
    pinfl: string
    document: string
    profile: IIPProfile
    documents: IIPDocument[]
    photo: { base64: string }
}

export interface IIPFetchResult {
    success: boolean
    data?: IIPResponse
    message?: string
}

// ── Fetch ─────────────────────────────────────────────────────────────────────

export async function fetchIIPPassport(
    pinfl: string,
    document: string,
    birth_date: string
): Promise<IIPFetchResult> {
    try {
        const url = new URL(IIP_BASE_URL)
        url.searchParams.set("pinfl", pinfl)
        url.searchParams.set("document", document)
        url.searchParams.set("birth_date", birth_date)
        url.searchParams.set("is_photo", "Y")
        url.searchParams.set("langId", "3")

        const res = await fetch(url.toString(), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${IIP_TOKEN}`,
            },
            // Server side da timeout
            signal: AbortSignal.timeout(15_000),
        })

        if (!res.ok) {
            const text = await res.text()
            return {
                success: false,
                message: `IIP API xatosi: ${res.status} — ${text.slice(0, 100)}`,
            }
        }

        const data: IIPResponse = await res.json()

        if (!data?.profile) {
            return { success: false, message: "IIP API bo'sh javob qaytardi" }
        }

        return { success: true, data }
    } catch (err: unknown) {
        if (err instanceof Error && err.name === "TimeoutError") {
            return { success: false, message: "IIP API javob bermadi (timeout)" }
        }
        return { success: false, message: "IIP API ga ulanishda xato" }
    }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function buildFullNames(profile: IIPProfile) {
    const full_name_lat = [profile.surnamelat, profile.namelat, profile.patronymlat]
        .filter(Boolean).join(" ")

    const full_name_cyr = [profile.surnamecyr, profile.namecyr, profile.patronymcyr]
        .filter(Boolean).join(" ")

    return { full_name_lat, full_name_cyr }
}
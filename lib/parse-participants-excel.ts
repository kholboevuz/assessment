// lib/parse-participants-excel.ts
import * as XLSX from "xlsx"


export interface ParsedParticipant {
    pinfl: string
    document: string
    birth_date: string
}

export interface ParticipantParseResult {
    success: boolean
    items: ParsedParticipant[]
    errors: string[]
    totalRows: number
    validCount: number
}

function normalizeDate(raw: string): string {
    // Excel bazan 44927 (serial) yoki "04.04.2004" yoki "2004-04-04" beradi
    const str = String(raw ?? "").trim()

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str

    // DD.MM.YYYY yoki DD/MM/YYYY
    const dmy = str.match(/^(\d{2})[./](\d{2})[./](\d{4})$/)
    if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`

    // Excel date serial
    const num = Number(raw)
    if (!isNaN(num) && num > 10000) {
        const d = XLSX.SSF.parse_date_code(num)
        if (d) {
            const mm = String(d.m).padStart(2, "0")
            const dd = String(d.d).padStart(2, "0")
            return `${d.y}-${mm}-${dd}`
        }
    }

    return str
}

export function parseParticipantsExcel(buffer: Buffer): ParticipantParseResult {
    const errors: string[] = []
    const items: ParsedParticipant[] = []
    const seen = new Set<string>()

    let workbook: XLSX.WorkBook
    try {
        workbook = XLSX.read(buffer, { type: "buffer", cellDates: false })
    } catch {
        return { success: false, items: [], errors: ["Excel fayl o'qib bo'lmadi"], totalRows: 0, validCount: 0 }
    }

    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" })

    if (!rows.length) {
        return { success: false, items: [], errors: ["Excel bo'sh"], totalRows: 0, validCount: 0 }
    }

    rows.forEach((row, i) => {
        const rowNum = i + 2

        const pinfl = String(row["pinfl"] ?? row["PINFL"] ?? "").trim().replace(/\D/g, "")
        const document = String(row["document"] ?? row["passport"] ?? row["DOCUMENT"] ?? "").trim().toUpperCase()
        const birthRaw = row["birth_date"] ?? row["tug'ilgan_sana"] ?? row["birthday"] ?? ""
        const birth_date = normalizeDate(String(birthRaw))

        // Validatsiya
        if (!pinfl) {
            errors.push(`${rowNum}-qator: PINFL bo'sh`)
            return
        }
        if (!/^\d{14}$/.test(pinfl)) {
            errors.push(`${rowNum}-qator: PINFL 14 ta raqam bo'lishi kerak (${pinfl})`)
            return
        }
        if (!document) {
            errors.push(`${rowNum}-qator: Passport seriyasi bo'sh`)
            return
        }
        if (!birth_date || !/^\d{4}-\d{2}-\d{2}$/.test(birth_date)) {
            errors.push(`${rowNum}-qator: Tug'ilgan sana noto'g'ri format (YYYY-MM-DD kerak, keldi: "${birthRaw}")`)
            return
        }

        // Duplicate ichida
        if (seen.has(pinfl)) {
            errors.push(`${rowNum}-qator: ${pinfl} PINFL takroran uchraydi — o'tkazib yuborildi`)
            return
        }
        seen.add(pinfl)

        items.push({ pinfl, document, birth_date })
    })

    return {
        success: items.length > 0,
        items,
        errors,
        totalRows: rows.length,
        validCount: items.length,
    }
}
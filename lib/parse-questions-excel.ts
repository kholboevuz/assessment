
import { IAnswer } from "@/models/question-models";
import * as XLSX from "xlsx";


const ANSWER_LABELS = ["A", "B", "C", "D", "E"] as const;

export interface ParsedQuestion {
    question_text: string;
    answers: IAnswer[];
}

export interface ParseResult {
    success: boolean;
    questions: ParsedQuestion[];
    errors: string[];
    total: number;
    valid: number;
}

export function parseQuestionsExcel(buffer: Buffer): ParseResult {
    const errors: string[] = [];
    const questions: ParsedQuestion[] = [];

    let workbook: XLSX.WorkBook;
    try {
        workbook = XLSX.read(buffer, { type: "buffer" });
    } catch {
        return { success: false, questions: [], errors: ["Excel fayl o'qib bo'lmadi"], total: 0, valid: 0 };
    }

    // First sheet
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, {
        defval: "",
        raw: false,
    });

    if (rows.length === 0) {
        return { success: false, questions: [], errors: ["Excel fayl bo'sh"], total: 0, valid: 0 };
    }

    rows.forEach((row, i) => {
        const rowNum = i + 2; // 1-qator sarlavha

        const questionText = String(row["question"] ?? "").trim();
        if (!questionText) {
            errors.push(`${rowNum}-qator: savol matni bo'sh`);
            return;
        }

        const answers: IAnswer[] = [];
        let hasAtLeastOne = false;

        for (const label of ANSWER_LABELS) {
            const text = String(row[label] ?? "").trim();
            const scoreRaw = row[`${label}-SCORE`];
            const score = scoreRaw !== "" && scoreRaw !== null && scoreRaw !== undefined
                ? Number(scoreRaw)
                : null;

            if (!text && score === null) continue; // Bu ustun yo'q — o'tkazib yubor

            if (!text) {
                errors.push(`${rowNum}-qator: ${label} javob matni bo'sh`);
                continue;
            }

            if (score === null || isNaN(score)) {
                errors.push(`${rowNum}-qator: ${label}-SCORE son emas`);
                continue;
            }

            answers.push({ label, text, score });
            hasAtLeastOne = true;
        }

        if (!hasAtLeastOne) {
            errors.push(`${rowNum}-qator: kamida 1 ta to'liq javob bo'lishi kerak`);
            return;
        }

        questions.push({ question_text: questionText, answers });
    });

    return {
        success: questions.length > 0,
        questions,
        errors,
        total: rows.length,
        valid: questions.length,
    };
}
"use client"

import { useState, useRef } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react"

interface FormState {
  pinfl: string
  passport: string
}

interface FormErrors {
  pinfl?: string
  passport?: string
}

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const [values, setValues] = useState<FormState>({ pinfl: "", passport: "" })
  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [isLoading, setIsLoading] = useState(false)
  const passportRef = useRef<HTMLInputElement>(null)

  // ── Validators ──────────────────────────────────────────────────────────────
  const validatePinfl = (val: string): string | undefined => {
    if (!val) return "PINFL kiritilishi shart"
    if (val.length !== 14) return "PINFL 14 ta raqamdan iborat bo'lishi kerak"
    return undefined
  }

  const validatePassport = (val: string): string | undefined => {
    if (!val) return "Passport seriyasi kiritilishi shart"
    if (!/^[A-Z]{2}/.test(val))
      return "Passport seriyasi 2 ta harf bilan boshlanishi kerak"
    if (val.length < 9)
      return "Passport seriyasi to'liq kiritilmagan (masalan: AA1234567)"
    return undefined
  }

  // ── PINFL ────────────────────────────────────────────────────────────────────
  const handlePinflChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 14)
    setValues((prev) => ({ ...prev, pinfl: raw }))
    if (touched.pinfl) {
      setErrors((prev) => ({ ...prev, pinfl: validatePinfl(raw) }))
    }
    if (raw.length === 14) {
      // Xatoni tozalab, keyin focus o'tkazamiz
      setErrors((prev) => ({ ...prev, pinfl: undefined }))
      passportRef.current?.focus()
    }
  }

  // onBlur da DOM qiymatini o'qiymiz — React state'ga bog'liq emasmiz
  const handlePinflBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const currentVal = e.target.value.replace(/\D/g, "")
    setTouched((prev) => ({ ...prev, pinfl: true }))
    setErrors((prev) => ({ ...prev, pinfl: validatePinfl(currentVal) }))
  }

  // ── Passport ─────────────────────────────────────────────────────────────────
  const handlePassportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Bo'sh joyni olib tashlaymiz, uppercase qilamiz
    const raw = e.target.value.replace(/\s/g, "").toUpperCase()
    let result = ""
    for (let i = 0; i < raw.length && result.length < 9; i++) {
      const ch = raw[i]
      if (result.length < 2) {
        if (/[A-Z]/.test(ch)) result += ch
      } else {
        if (/[0-9]/.test(ch)) result += ch
      }
    }
    setValues((prev) => ({ ...prev, passport: result }))
    if (touched.passport) {
      setErrors((prev) => ({ ...prev, passport: validatePassport(result) }))
    }
  }

  const handlePassportBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const currentVal = e.target.value.replace(/\s/g, "")
    setTouched((prev) => ({ ...prev, passport: true }))
    setErrors((prev) => ({ ...prev, passport: validatePassport(currentVal) }))
  }

  // ── Submit ───────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched({ pinfl: true, passport: true })

    const pinflErr = validatePinfl(values.pinfl)
    const passportErr = validatePassport(values.passport)
    setErrors({ pinfl: pinflErr, passport: passportErr })

    if (pinflErr || passportErr) return

    setIsLoading(true)
    try {
      await new Promise((r) => setTimeout(r, 1500))
    } finally {
      setIsLoading(false)
    }
  }

  // "AA 1234567" formatida ko'rsatish
  const formatPassportDisplay = (val: string) =>
    val.length > 2 ? `${val.slice(0, 2)} ${val.slice(2)}` : val

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      <FieldGroup>
        {/* ── Header ── */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex items-center justify-center w-11 h-11 rounded-full bg-primary/10 mb-1">
            <ShieldCheck className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Tizimga kirish</h1>
          <p className="text-sm text-balance text-muted-foreground max-w-xs">
            Tizimga kirish uchun PINFL va passport seriya raqamingizni kiriting
          </p>
        </div>

        {/* ── PINFL ── */}
        <Field>
          <FieldLabel htmlFor="pinfl">
            PINFL
            <span className="text-destructive ml-0.5">*</span>
          </FieldLabel>
          <div className="relative">
            <Input
              id="pinfl"
              inputMode="numeric"
              placeholder="14 ta raqam"
              value={values.pinfl}
              onChange={handlePinflChange}
              onBlur={handlePinflBlur}
              maxLength={14}
              autoComplete="off"
              className={cn(
                "bg-background font-mono tracking-widest pr-16 transition-colors",
                touched.pinfl && errors.pinfl
                  ? "border-destructive focus-visible:ring-destructive/30"
                  : touched.pinfl && !errors.pinfl && values.pinfl.length > 0
                    ? "border-green-500 focus-visible:ring-green-500/30"
                    : ""
              )}
            />
            <span
              className={cn(
                "absolute right-3 top-1/2 -translate-y-1/2 text-xs tabular-nums select-none pointer-events-none",
                values.pinfl.length === 14
                  ? "text-green-500"
                  : "text-muted-foreground"
              )}
            >
              {values.pinfl.length}/14
            </span>
          </div>
          {touched.pinfl && errors.pinfl && (
            <p className="flex items-center gap-1.5 text-xs text-destructive mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.pinfl}
            </p>
          )}
        </Field>

        {/* ── Passport ── */}
        <Field>
          <FieldLabel htmlFor="passport">
            Passport seriyasi
            <span className="text-destructive ml-0.5">*</span>
          </FieldLabel>
          <div className="relative">
            <Input
              id="passport"
              ref={passportRef}
              placeholder="AA 1234567"
              value={formatPassportDisplay(values.passport)}
              onChange={handlePassportChange}
              onBlur={handlePassportBlur}
              maxLength={10}
              autoComplete="off"
              className={cn(
                "bg-background font-mono tracking-widest uppercase pr-16 transition-colors",
                touched.passport && errors.passport
                  ? "border-destructive focus-visible:ring-destructive/30"
                  : touched.passport &&
                    !errors.passport &&
                    values.passport.length > 0
                    ? "border-green-500 focus-visible:ring-green-500/30"
                    : ""
              )}
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground select-none pointer-events-none tabular-nums">
              {values.passport.length < 2 ? "harf" : `${values.passport.length}/9`}
            </span>
          </div>
          {touched.passport && errors.passport ? (
            <p className="flex items-center gap-1.5 text-xs text-destructive mt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.passport}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground mt-1">
              Masalan: <span className="font-mono">AA 1234567</span>
            </p>
          )}
        </Field>

        {/* ── Submit ── */}
        <Field>
          <Button
            type="submit"
            className="w-full font-semibold"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Tekshirilmoqda...
              </>
            ) : (
              "Kirish"
            )}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
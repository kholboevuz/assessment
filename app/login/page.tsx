"use client"

import { LoginForm } from "@/components/login-form"
import { RiGalleryLine } from "@remixicon/react"
import Image from "next/image"

export default function LoginPage() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          <a href="#" className="flex items-center gap-2 font-medium">
            <Image src={"/logo.svg"} alt="Logo" width={80} height={80} />
            <div className="font-bold text-[11px]">
              <p>О‘zbekiston Respublikasi <br /> Prezidenti huzuridagi <br /> Davlat siyosati va boshqaruvi <br /> akademiyasi </p>
            </div>
          </a>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-xs">
            <LoginForm />
          </div>
        </div>
      </div>
      <div className="relative hidden bg-muted lg:block">
        <img
          src="/images/auth.png"
          alt="Image"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
        />
      </div>
    </div>
  )
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction } from "@/features/auth/actions";
import { INITIAL_AUTH_ACTION_STATE } from "@/features/auth/types";

type RegisterFormProps = {
  nextPath: string;
};

export function RegisterForm({ nextPath }: RegisterFormProps) {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    INITIAL_AUTH_ACTION_STATE,
  );

  return (
    <form action={formAction} className="mt-6 space-y-4" noValidate>
      <input type="hidden" name="next" value={nextPath} />

      {state.status === "error" && state.message ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.message}
        </div>
      ) : null}

      {state.status === "success" && state.message ? (
        <div
          role="status"
          className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800"
        >
          {state.message}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="register-fullname"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Nama Lengkap
        </label>
        <input
          id="register-fullname"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          aria-invalid={Boolean(state.fieldErrors?.fullName)}
          aria-describedby={
            state.fieldErrors?.fullName ? "register-fullname-error" : undefined
          }
          placeholder="Contoh: Ahmad Ghifar"
          className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:outline-none"
        />
        {state.fieldErrors?.fullName ? (
          <p
            id="register-fullname-error"
            className="mt-1 text-xs font-medium text-red-700"
          >
            {state.fieldErrors.fullName}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="register-email"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Email
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={
            state.fieldErrors?.email ? "register-email-error" : undefined
          }
          placeholder="nama@contoh.com"
          className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:outline-none"
        />
        {state.fieldErrors?.email ? (
          <p
            id="register-email-error"
            className="mt-1 text-xs font-medium text-red-700"
          >
            {state.fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="register-phone"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Nomor WhatsApp <span className="font-normal text-neutral-500">(Opsional)</span>
        </label>
        <input
          id="register-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          aria-invalid={Boolean(state.fieldErrors?.phone)}
          aria-describedby={
            state.fieldErrors?.phone ? "register-phone-error" : undefined
          }
          placeholder="081234567890"
          className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:outline-none"
        />
        {state.fieldErrors?.phone ? (
          <p
            id="register-phone-error"
            className="mt-1 text-xs font-medium text-red-700"
          >
            {state.fieldErrors.phone}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Kata Sandi
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={Boolean(state.fieldErrors?.password)}
            aria-describedby={
              state.fieldErrors?.password ? "register-password-error" : undefined
            }
            placeholder="Minimal 8 karakter"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:outline-none"
          />
          {state.fieldErrors?.password ? (
            <p
              id="register-password-error"
              className="mt-1 text-xs font-medium text-red-700"
            >
              {state.fieldErrors.password}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="register-confirm-password"
            className="mb-1.5 block text-sm font-semibold text-neutral-800"
          >
            Ulangi Kata Sandi
          </label>
          <input
            id="register-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
            aria-describedby={
              state.fieldErrors?.confirmPassword
                ? "register-confirm-password-error"
                : undefined
            }
            placeholder="Ketik ulang sandi"
            className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:outline-none"
          />
          {state.fieldErrors?.confirmPassword ? (
            <p
              id="register-confirm-password-error"
              className="mt-1 text-xs font-medium text-red-700"
            >
              {state.fieldErrors.confirmPassword}
            </p>
          ) : null}
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
      >
        {isPending ? "Mendaftarkan akun..." : "Buat Akun Gratis"}
      </button>

      <p className="pt-2 text-center text-sm text-neutral-600">
        Sudah punya akun?{" "}
        <Link
          href={`/masuk?next=${encodeURIComponent(nextPath)}`}
          className="font-semibold text-brand-700 underline-offset-4 hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}

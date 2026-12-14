"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/features/auth/actions";
import { INITIAL_AUTH_ACTION_STATE } from "@/features/auth/types";

type LoginFormProps = {
  nextPath: string;
  initialError?: string | null;
};

export function LoginForm({ nextPath, initialError }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_AUTH_ACTION_STATE,
  );

  const bannerMessage =
    state.status === "error" ? state.message : initialError ?? null;

  return (
    <form action={formAction} className="mt-6 space-y-4" noValidate>
      <input type="hidden" name="next" value={nextPath} />

      {bannerMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {bannerMessage}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="login-email"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? "login-email-error" : undefined}
          placeholder="nama@contoh.com"
          className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:outline-none"
        />
        {state.fieldErrors?.email ? (
          <p id="login-email-error" className="mt-1 text-xs font-medium text-red-700">
            {state.fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="login-password"
          className="mb-1.5 block text-sm font-semibold text-neutral-800"
        >
          Kata Sandi
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={
            state.fieldErrors?.password ? "login-password-error" : undefined
          }
          placeholder="Masukkan kata sandi"
          className="min-h-[44px] w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-600 focus:outline-none"
        />
        {state.fieldErrors?.password ? (
          <p id="login-password-error" className="mt-1 text-xs font-medium text-red-700">
            {state.fieldErrors.password}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:bg-neutral-300 disabled:text-neutral-600"
      >
        {isPending ? "Memproses masuk..." : "Masuk ke Akun"}
      </button>

      <p className="pt-2 text-center text-sm text-neutral-600">
        Belum punya akun?{" "}
        <Link
          href={`/daftar?next=${encodeURIComponent(nextPath)}`}
          className="font-semibold text-brand-700 underline-offset-4 hover:underline"
        >
          Daftar sebagai Seller atau Pembeli
        </Link>
      </p>
    </form>
  );
}

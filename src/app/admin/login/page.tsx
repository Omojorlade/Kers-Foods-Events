
"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  adminLogin,
  type LoginState,
} from "@/app/admin/actions";

const initialState: LoginState = {
  error: "",
};

export default function AdminLoginPage() {
  const [state, formAction, pending] =
    useActionState(adminLogin, initialState);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F5ED] px-5 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-lg">
        <div className="bg-[#103F32] px-8 py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#C8A86B] text-3xl text-[#C8A86B]">
            K
          </div>

          <h1 className="mt-5 font-serif text-3xl text-white">
            KERS Admin
          </h1>

          <p className="mt-2 text-sm text-[#F8F5ED]">
            Foods & Events Management
          </p>
        </div>

        <div className="p-8">
          <h2 className="font-serif text-2xl text-[#103F32]">
            Administrator Login
          </h2>

          <p className="mt-2 text-sm text-gray-600">
            Sign in with your authorised
            administrator account.
          </p>

          <form action={formAction} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-[#103F32]"
              >
                Email Address
              </label>

              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 focus:outline-2 focus:outline-[#103F32]"
                placeholder="admin@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-[#103F32]"
              >
                Password
              </label>

              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 focus:outline-2 focus:outline-[#103F32]"
                placeholder="Enter your password"
              />
            </div>

            {state.error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
              >
                {state.error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-lg bg-[#103F32] px-5 py-3 font-semibold text-white hover:bg-[#205646] disabled:opacity-60"
            >
              {pending ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-500">
            Authorised KERS personnel only.
          </p>

          <div className="mt-6 border-t pt-5 text-center">
            <Link
              href="/"
              className="text-sm text-[#103F32] underline"
            >
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

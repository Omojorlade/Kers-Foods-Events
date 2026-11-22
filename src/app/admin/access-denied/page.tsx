
import Link from "next/link";
import { adminLogout } from "@/app/admin/actions";


export default function AccessDeniedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F5ED] px-6">
      <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-sm">
        <h1 className="font-serif text-3xl text-[#103F32]">
          Access Denied
        </h1>

        <p className="mt-4 text-gray-700">
          Your account does not have permission
          to access the KERS administration area.
        </p>

        <form action={adminLogout} className="mt-6">
          <button
            type="submit"
            className="rounded-lg bg-[#103F32] px-6 py-3 font-medium text-white"
          >
            Sign Out
          </button>
        </form>

        <Link
          href="/"
          className="mt-5 inline-block text-sm text-[#103F32] underline"
        >
          Return to Website
        </Link>
      </div>
    </main>
  );
}

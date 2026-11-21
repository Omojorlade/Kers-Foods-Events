
export default function Loading() {
  return (
    <main
      className="min-h-screen bg-[#F8F5ED] px-6 py-16"
      role="status"
      aria-label="Loading product information"
    >
      <div className="mx-auto max-w-6xl animate-pulse">
        <div className="mb-10 h-5 w-48 rounded bg-gray-200" />

        <div className="grid gap-10 md:grid-cols-2">
          <div className="h-80 rounded-2xl bg-gray-200" />

          <div className="space-y-5">
            <div className="h-10 w-3/4 rounded bg-gray-200" />
            <div className="h-8 w-1/3 rounded bg-gray-200" />
            <div className="h-5 w-full rounded bg-gray-200" />
            <div className="h-5 w-2/3 rounded bg-gray-200" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading product...</span>
    </main>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import ServiceLanding from "@/components/services/ServiceLanding";

export const metadata: Metadata = {
  title: "Catering | KERS Foods & Events",
  description: "Explore KERS Foods & Events services and request a personalised quotation across the UK.",
};

export default function Page() {
  return (
    <Suspense fallback={<main className="container py-16 text-center">Loading service...</main>}>
      <ServiceLanding service="catering" />
    </Suspense>
  );
}

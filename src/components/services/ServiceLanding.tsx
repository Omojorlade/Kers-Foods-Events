import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { SERVICE_PAGES, type ServiceId } from "@/lib/service-pages";

async function getServiceImage(id: ServiceId, fallback: string) {
  try {
    const supabase = createSupabaseAdmin();
    const { data, error } = await supabase
      .from("homepage_service_images")
      .select("image_path,alt_text")
      .eq("service_key", id)
      .maybeSingle();
    if (error || !data?.image_path) return { src: fallback, alt: "", remote: false };
    return {
      src: supabase.storage.from("site-images").getPublicUrl(data.image_path).data.publicUrl,
      alt: data.alt_text || "",
      remote: true,
    };
  } catch {
    return { src: fallback, alt: "", remote: false };
  }
}

export default async function ServiceLanding({ service }: { service: ServiceId }) {
  // Next.js 16 cacheComponents: request-time Supabase access stays within Suspense.
  await connection();
  const page = SERVICE_PAGES[service];
  const photo = await getServiceImage(service, page.imageFallback);
  const quoteUrl = `/request-quote?service=${encodeURIComponent(page.quoteHint)}`;

  return (
    <main>
      <section className="bg-[#103F32] text-white">
        <div className="container grid min-h-[440px] items-center gap-8 py-12 lg:grid-cols-2 lg:py-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#E8BC56]">{page.eyebrow}</p>
            <h1 className="mt-5 font-serif text-4xl leading-tight md:text-5xl">{page.heading}</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/90">{page.introduction}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={quoteUrl} className="button button-gold">Request a Quote</Link>
              <Link href="/plan-event" className="button button-outline-light">Plan an Event</Link>
            </div>
          </div>
          <div className="relative min-h-[300px] overflow-hidden rounded-2xl bg-[#0A352A] shadow-xl md:min-h-[390px]">
            <Image src={photo.src} alt={photo.alt || page.imageAlt} fill unoptimized={photo.remote} sizes="(max-width: 1024px) 92vw, 45vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-heading"><h2>Why choose KERS?</h2><p>Thoughtful service for every celebration.</p></div>
        <div className="grid gap-5 md:grid-cols-3">
          {page.highlights.map((item) => (
            <article key={item.title} className="rounded-xl border border-[#E9E2D5] bg-white p-6 shadow-sm">
              <span className="text-2xl text-[#B99146]" aria-hidden="true">✦</span>
              <h3 className="mt-3 font-serif text-2xl text-[#103F32]">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-white/70 py-12">
        <div className="container">
          <div className="section-heading"><h2>Occasions & options</h2><p>Tell us what you&apos;re planning.</p></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {page.examples.map((example) => (
              <div key={example} className="rounded-xl border border-[#E9E2D5] bg-[#F8F5ED] p-5 font-semibold text-[#103F32]">{example}</div>
            ))}
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-heading"><h2>How it works</h2><p>Simple enquiries, personalised quotations.</p></div>
        <div className="grid gap-5 md:grid-cols-3">
          {page.steps.map((step, i) => (
            <article key={step.title} className="rounded-xl bg-white p-6 shadow-sm">
              <span className="font-serif text-3xl text-[#B99146]">0{i + 1}</span>
              <h3 className="mt-3 font-serif text-xl text-[#103F32]">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container pb-14">
        <div className="event-banner">
          <div><h2>Let&apos;s make your event special.</h2><p>Tell us the date, location and what you need. Availability and all charges are confirmed by quotation.</p></div>
          <Link href={quoteUrl} className="button button-gold">Get a Personalised Quote</Link>
        </div>
      </section>
    </main>
  );
}

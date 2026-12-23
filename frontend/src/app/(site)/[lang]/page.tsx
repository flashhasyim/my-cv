import Link from "next/link";
import { notFound } from "next/navigation";
import { getCv, pick } from "@/lib/cv";
import { dictionary, hasLocale } from "@/lib/i18n";

// Data diambil dari API saat request (di-cache 60 detik), bukan saat build.
export const dynamic = "force-dynamic";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="border-b border-border pb-2 text-sm font-semibold uppercase tracking-widest text-muted">
        {title}
      </h2>
      <div className="mt-5 space-y-8">{children}</div>
    </section>
  );
}

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  const t = dictionary[lang];
  const cv = await getCv();
  const { profile } = cv;
  const other = lang === "en" ? "id" : "en";
  const pdf = lang === "id" ? profile.cvPdfIdUrl : profile.cvPdfEnUrl;
  const range = (start: number, end: number | null) => `${start} – ${end ?? t.present}`;

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-5">
          {profile.photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.photoUrl}
              alt={profile.name}
              className="h-24 w-24 rounded-full object-cover"
            />
          )}
          <div>
            <h1 className="text-4xl font-bold tracking-tight">{profile.name}</h1>
            <p className="mt-1 text-lg text-muted">{pick(profile, "title", lang)}</p>
          </div>
        </div>
        <nav className="no-print flex gap-3 text-sm">
          <Link href={`/${other}`} className="rounded border border-border px-3 py-1 hover:bg-border/50">
            {other.toUpperCase()}
          </Link>
          {pdf && (
            <a href={pdf} className="rounded bg-accent px-3 py-1 text-white hover:opacity-90">
              {t.downloadCv}
            </a>
          )}
        </nav>
      </header>

      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        <li>{profile.location}</li>
        {profile.email && (
          <li>
            <a className="hover:text-accent" href={`mailto:${profile.email}`}>{profile.email}</a>
          </li>
        )}
        {profile.phone && <li>{profile.phone}</li>}
        {profile.linkedin && (
          <li>
            <a className="hover:text-accent" href={profile.linkedin} rel="noopener noreferrer" target="_blank">LinkedIn</a>
          </li>
        )}
        {profile.github && (
          <li>
            <a className="hover:text-accent" href={profile.github} rel="noopener noreferrer" target="_blank">GitHub</a>
          </li>
        )}
      </ul>

      <Section title={t.summary}>
        <p className="leading-relaxed">{pick(profile, "summary", lang)}</p>
      </Section>

      <Section title={t.experience}>
        {cv.experiences.map((e) => (
          <article key={e.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">{pick(e, "role", lang)}</h3>
              <span className="text-sm text-muted">{range(e.startYear, e.endYear)}</span>
            </div>
            <p className="text-sm text-muted">{e.company}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
              {pick(e, "bullets", lang).map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </article>
        ))}
      </Section>

      <Section title={t.projects}>
        {cv.projects.map((p) => (
          <article key={p.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">{pick(p, "title", lang)}</h3>
              {p.url && (
                <a className="text-sm text-accent hover:underline" href={p.url} rel="noopener noreferrer" target="_blank">
                  {t.visit} ↗
                </a>
              )}
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
              {pick(p, "bullets", lang).map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            {p.techs.length > 0 && (
              <p className="mt-2 flex flex-wrap gap-2">
                {p.techs.map((tech) => (
                  <span key={tech} className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
                    {tech}
                  </span>
                ))}
              </p>
            )}
            {p.screenshotUrls.length > 0 && (
              <div className="no-print mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {p.screenshotUrls.map((src, i) => (
                  <a key={src} href={src} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${pick(p, "title", lang)} – screenshot ${i + 1}`}
                      loading="lazy"
                      className="aspect-video w-full rounded border border-border object-cover object-top transition-opacity hover:opacity-80"
                    />
                  </a>
                ))}
              </div>
            )}
          </article>
        ))}
      </Section>

      <Section title={t.skills}>
        <dl className="space-y-2">
          {cv.skillGroups.map((g) => (
            <div key={g.id} className="sm:flex sm:gap-4">
              <dt className="w-44 shrink-0 font-semibold">{pick(g, "name", lang)}</dt>
              <dd className="text-muted">{g.items.join(" · ")}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title={t.education}>
        {cv.educations.map((e) => (
          <article key={e.id} className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-semibold">{pick(e, "degree", lang)}</h3>
              <p className="text-sm text-muted">{e.institution}</p>
            </div>
            <span className="text-sm text-muted">{range(e.startYear, e.endYear)}</span>
          </article>
        ))}
      </Section>

      <Section title={t.languages}>
        <ul className="space-y-1">
          {cv.languages.map((l) => (
            <li key={l.id}>
              <span className="font-semibold">{pick(l, "name", lang)}</span>{" "}
              <span className="text-muted">({pick(l, "level", lang)})</span>
            </li>
          ))}
        </ul>
      </Section>

      {pick(profile, "interests", lang).length > 0 && (
        <Section title={t.interests}>
          <p>{pick(profile, "interests", lang).join(", ")}</p>
        </Section>
      )}
    </main>
  );
}

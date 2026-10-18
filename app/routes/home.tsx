import { Link, useSearchParams } from "react-router";
import { t } from "~/i18n";
import { linkTo } from "~/state";

const CARDS = [
  { to: "/investor", title: t.home.investorTitle, body: t.home.investorBody, tag: t.nav.investor },
  { to: "/saver", title: t.home.saverTitle, body: t.home.saverBody, tag: t.nav.saver },
  { to: "/compare", title: t.home.compareTitle, body: t.home.compareBody, tag: t.nav.compare },
];

export default function Home() {
  const [search] = useSearchParams();
  return (
    <div className="mx-auto max-w-4xl py-6">
      <p className="text-sm font-medium text-accent-ink">{t.app.name}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t.app.tagline}</h1>
      <h2 className="mt-10 text-sm font-medium uppercase tracking-wide text-muted">{t.home.title}</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        {CARDS.map((card) => (
          <Link
            key={card.to}
            to={linkTo(card.to, search)}
            className="group rounded-xl border border-line bg-surface p-5 transition hover:border-accent"
          >
            <div className="text-xs font-medium uppercase tracking-wide text-accent-ink">{card.tag}</div>
            <div className="mt-2 font-semibold text-ink">{card.title}</div>
            <p className="mt-2 text-sm text-ink-2">{card.body}</p>
            <div className="mt-4 text-sm text-accent-ink group-hover:underline">{t.home.start} →</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/i18n';

export default async function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  const lang = await getLang();
  return (
    <nav aria-label={t(lang).breadcrumb} className="text-sm text-ink-mute print:hidden">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>{lang === 'ar' ? '‹' : '›'}</span>}
            {it.href ? <a href={it.href} className="hover:text-ink hover:underline">{it.name}</a> : <span className="text-ink-soft">{it.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

import { SITE } from '@/site.config';
/**
 * Languages. English lives at the usual addresses; Arabic at the same addresses under /ar
 * (the middleware rewrites /ar/... to the English route and flags the request as Arabic).
 * Interface text is translated here; entry text comes from the database (event_translations).
 */
export type Lang = 'en' | 'ar';
export const LANGS: Lang[] = ['en', 'ar'];
export const LANG_HEADER = 'x-lot-lang';
export const PATH_HEADER = 'x-lot-path';

/** Routes that exist in Arabic. Other /ar/... addresses redirect to the English page. */
export const ARABIC_ROUTES = [/^\/$/, /^\/events$/, /^\/events\/[^/]+$/, /^\/periods\/[^/]+$/, /^\/actors\/[^/]+$/, /^\/about$/, /^\/contributors$/, /^\/test$/];
export const hasArabic = (path: string) => ARABIC_ROUTES.some((re) => re.test(path.split('?')[0] || '/'));

/** A site path in the given language: "/events" → "/ar/events". */
export function lp(lang: Lang | undefined, path: string) {
  if (lang !== 'ar') return path;
  if (path === '/' ) return '/ar';
  if (path.startsWith('/?') || path.startsWith('/#')) return `/ar${path.slice(1)}`;
  return `/ar${path}`;
}

/** The same page in the other language (English-only pages map to the Arabic home page). */
export function switchPath(lang: Lang, currentPath: string) {
  const [path, query = ''] = currentPath.split('?');
  if (lang === 'ar') {
    const en = path === '/ar' ? '/' : path.replace(/^\/ar(?=\/)/, '');
    return en + (query ? `?${query}` : '');
  }
  return hasArabic(path) ? lp('ar', path) + (query ? `?${query}` : '') : '/ar';
}

export const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * Arabic counted nouns: 1 → singular phrase, 2 → dual, 3–10 → plural, 11+ → singular accusative.
 * Digits stay Western (2011), as chosen for the site.
 */
export function arCount(n: number, f: { one: string; two: string; few: string; many: string; zero?: string }) {
  if (n === 0) return f.zero ?? `0 ${f.many}`;
  if (n === 1) return f.one;
  if (n === 2) return f.two;
  if (n % 100 >= 3 && n % 100 <= 10) return `${n} ${f.few}`;
  return `${n} ${f.many}`;
}
const enCount = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const en = {
  dir: 'ltr' as 'ltr' | 'rtl',
  siteName: SITE.name.en as string,
  siteDescription: SITE.description.en as string,
  footerBlurb: SITE.footerBlurb.en as string,
  home: 'home',
  nav: { timeline: 'Timeline', events: 'All events', data: 'Open data', about: 'About', main: 'Main' },
  switchTo: 'العربية',
  switchToLang: 'ar' as Lang,
  switchLabel: 'اقرأ بالعربية',
  englishOnly: '',
  footer: {
    explore: 'Explore', about: 'About', contribute: 'Contribute', legal: 'Legal',
    sources: 'Sources library', data: 'Download the data', embed: 'Embed the timeline',
    aboutUs: 'About us', principles: 'Editorial principles', methodology: 'Methodology', cite: 'How to cite', licence: 'Licence and reuse',
    contributeText: 'Spotted an error, or know an event or source we’re missing?', suggest: 'Suggest an event or correction',
    ownCountry: 'Want a timeline like this for your country?', ownCountryLink: 'The code is free on GitHub',
    licensedUnder: 'Text licensed under', notCovered: 'Images and quotations belong to their owners; see their credits.', privacy: 'Privacy and cookies', sourceCode: 'Source code (AGPL)', contributors: 'Contributors and supporters',
  },
  demoNotice: 'Some entries are demonstration content awaiting editorial review.',
  cookie: {
    text: 'With your permission, we use Google Analytics cookies to count visits and see which pages are read. Nothing is loaded unless you accept.',
    privacy: 'Privacy and cookies', decline: 'Decline', accept: 'Accept', label: 'Cookie consent', settings: 'Cookie settings',
  },
  darkMode: 'Dark mode',
  timeline: {
    label: 'Timeline', present: 'Present', later: 'Later', earlier: 'Earlier', zoomIn: 'Zoom in', zoomOut: 'Zoom out', controls: 'Timeline controls',
    region: 'Interactive timeline. Drag or use the arrow keys to move, plus and minus to zoom.', clickToZoom: 'click to zoom', now: 'present', placeholder: 'Placeholder',
  },
  archive: {
    none: 'No events have been published yet.', noMatch: 'No events match these filters.', reset: 'Reset filters',
    periods: 'Historical periods', zoomPeriod: 'Zoom to this period', now: 'now',
    searchTitle: 'Search the archive', searchPlaceholder: 'Search by keyword, person, place or year',
    more: 'More filters', fewer: 'Fewer filters', from: 'From year', to: 'To year', period: 'Period', allPeriods: 'All periods',
    actor: 'Person or institution', anyone: 'Anyone',
    match: (n: number, total: number) => `${n} of ${total} events match your filters`,
    inArchive: (n: number) => `${n} events in the archive`,
    featured: 'Featured event', readFull: 'Read the full entry', references: (n: number) => enCount(n, 'reference', 'references'),
    browseAll: 'Browse all events chronologically →',
  },
  modal: { close: 'Close', later: '← Later', earlier: 'Earlier →', laterLabel: 'Later event', earlierLabel: 'Earlier event', open: 'Open page' },
  event: {
    approximate: '(approximate)', disputed: 'Disputed points & differing interpretations', actors: 'Main actors',
    references: 'References & resources', allSources: 'All sources →', noRefs: 'No references have been attached to this entry yet.',
    source: 'Source:', keywords: 'Keywords:', updated: 'Last updated', opensNewTab: '(opens in a new tab)',
    errorPrompt: 'Spotted an error or have a source?', suggest: 'Suggest a correction',
    citeAs: 'Cite as:', licenceLine: 'Text licensed under CC BY 4.0 (creativecommons.org/licenses/by/4.0). Images and quotations are not covered; see their credits.', imageRights: 'Not covered by the site’s CC BY 4.0 licence.',
    earlier: '← Earlier', later: 'Later →', neighbours: 'Earlier and later events',
    viewOnTimeline: 'View on the timeline', allEvents: 'All events', moreFrom: (p: string) => `More from ${p}`,
    notTranslated: '', notTranslatedNote: '', partlyTranslated: '', partlyTranslatedNote: '',
  },
  badge: {
    placeholder: 'Placeholder – not historical', placeholderTitle: 'Fictional sample content – not a historical event',
    review: 'Under editorial review', reviewTitle: 'Awaiting editorial verification',
    referenced: 'Referenced', referencedTitle: 'Content checked against the listed references',
    demo: 'Demo entry', demoTitle: 'Seeded demonstration entry',
  },
  resourceTypes: { academic: 'Academic', news: 'News', official: 'Official document', un: 'UN document', book: 'Book', archive: 'Archive', multimedia: 'Multimedia', other: 'Other' } as Record<string, string>,
  share: {
    share: 'Share', menu: 'Share this event', copy: 'Copy link', copied: 'Link copied', more: 'More options…', email: 'Email',
    text: (title: string, date: string) => `${title} (${date}) – ${SITE.name.en}`,
  },
  print: 'Print', printTitle: 'Print or save as PDF',
  cite: {
    title: 'How to cite this entry', copy: 'Copy', copied: 'Copied', download: (ext: string) => `Download .${ext}`, style: 'Citation style',
    risNote: 'RIS files open in Zotero, Mendeley, EndNote and most reference managers.',
    button: 'Cite', open: 'Cite this entry', hide: 'Hide',
    textOnly: 'The text of this entry is licensed under CC BY 4.0. Images, maps and quotations are not; see their credits.',
  },
  index: {
    filter: 'Filter this list', filterLabel: 'Filter the list of events', count: (n: number) => enCount(n, 'event', 'events'),
    newest: 'Newest first ↓', oldest: 'Oldest first ↑', none: 'No events match. Try a different word.', other: 'Other', present: 'present',
  },
  otd: {
    title: 'On this day', none: 'No recorded events on this date. Coming up:',
    ago: (n: number) => `${n} years ago`, tomorrow: 'tomorrow', inDays: (n: number) => `in ${n} days`,
    shareImage: 'Share as an image', story: 'Story', storyHint: 'Instagram, WhatsApp, Facebook', post: 'Post', postHint: 'Instagram, Facebook, X',
    making: 'Preparing image…', downloaded: 'Image downloaded', failed: 'Could not create the image. Please try again.',
    shareDay: 'Share this day', shareNative: 'Share…', copyImage: 'Copy image', imageCopied: 'Image copied', download: 'Download image',
    copyText: 'Copy text', textCopied: 'Text copied', postTo: 'Post to', previewAlt: 'Preview of the image',
    desktopHint: 'Copy the image, then paste it into your post. The links below fill in the text and the link.',
    postText: (date: string, titles: string[]) => `On this day, ${date}:\n${titles.join('\n')}`,
  },
  breadcrumb: 'Breadcrumb', crumbTimeline: 'Timeline', crumbEvents: 'All events',
  contributors: {
    title: 'Contributors and supporters', eyebrow: 'Acknowledgements',
    intro: 'This archive is built by many hands, online and off. These are the people and organisations who research, check, translate and correct its entries, and those who keep it running.',
    description: `The people and organisations who research, check, translate and correct the entries of ${SITE.name.en}, and those who support it.`,
    statContributors: 'Contributors', statContributions: 'Contributions', statTranslations: 'Translated entries',
    jump: 'Jump to',
    groups: {
      team: ['Editorial team', 'Write, review and publish entries'],
      translator: ['Translators', 'Bring the archive to Arabic readers'],
      community: ['Community contributors', 'Suggestions, corrections, documents and research, online and off'],
      supporter: ['Supporters', 'Individuals who help keep the archive running'],
      partner: ['Partners', 'Organisations who fund, host or work with the archive'],
    } as Record<string, [string, string]>,
    offline: 'Offline work', anonymous: (n: number) => `And ${enCount(n, 'contributor', 'contributors')} who asked not to be named.`,
    independence: 'Editorial independence.', independenceText: 'Supporters and partners have no say over what the archive publishes or how events are described. Every entry follows the same',
    principles: 'editorial principles', independenceEnd: ', whoever funds the work.',
    join: 'Add your name to this page',
    joinSuggest: ['Suggest or correct', 'Spotted an error, or hold documents, photos or memories of an event? Published contributions are credited here, if you wish.', 'Suggest a correction'],
    joinTranslate: ['Translate', 'Fluent in Arabic and English? Join the team bringing each entry to Arabic readers.', 'Volunteer to translate'],
    joinSupport: ['Support the archive', 'Help cover hosting and research. Supporters are listed by name only with permission.', 'Become a supporter'],
    translateSubject: 'Volunteering to translate', supportSubject: `Supporting ${SITE.name.en}`,
    permission: 'Names, photos and links appear only with permission. To be listed, change how you appear or be removed, write to',
    empty: 'Contributors will be listed here as the archive grows.',
    opens: '(opens their site)',
  },
  errors: {
    notFoundTitle: 'Page not found', notFoundEyebrow: 'Error 404',
    notFoundText: 'This page does not exist or has moved. If you followed a link to an event, it may have been renamed or merged with another entry.',
    didYouMean: 'Were you looking for one of these?',
    search: 'Search the archive', searchPlaceholder: 'Search events, people, places, years…', searchButton: 'Search',
    goTimeline: 'Go to the timeline', goEvents: 'Browse all events',
    report: 'Think a link is broken?', reportLink: 'Let us know',
    errorTitle: 'Something went wrong', errorEyebrow: 'Error',
    errorText: 'This page could not be loaded. This is usually temporary: please try again in a moment.',
    retry: 'Try again', reference: 'Reference', stillBroken: 'Still not working?',
  },
  pages: {
    eventsTitle: 'All events, chronologically', eventsIntro: 'Every published entry in the archive, grouped by historical period.',
    periodCount: (n: number) => enCount(n, 'event', 'events'), periodOnTimeline: 'See this period on the timeline →', printable: 'Printable edition (PDF)',
    periodEvents: 'Events, in order', periodNone: 'No published events in this period yet.', otherPeriods: 'Other periods', present: 'present',
    personKind: 'Person, institution or group', personEvents: (name: string) => `Events involving ${name}`, alsoSpelled: 'Also spelled:',
    alongside: 'Appears alongside', related: 'Related',
  },
  untranslated: '',
};

type Dict = typeof en;

const ar: Dict = {
  dir: 'rtl',
  siteName: SITE.name.ar as string,
  siteDescription: SITE.description.ar as string,
  footerBlurb: SITE.footerBlurb.ar as string,
  home: 'الصفحة الرئيسية',
  nav: { timeline: 'الخط الزمني', events: 'كل الأحداث', data: 'البيانات المفتوحة', about: 'من نحن', main: 'القائمة الرئيسية' },
  switchTo: 'English',
  switchToLang: 'en',
  switchLabel: 'Read in English',
  englishOnly: ' (بالإنجليزية)',
  footer: {
    explore: 'تصفّح', about: 'عن الموقع', contribute: 'شارك', legal: 'معلومات قانونية',
    sources: 'مكتبة المصادر', data: 'تنزيل البيانات', embed: 'تضمين الخط الزمني',
    aboutUs: 'من نحن', principles: 'المبادئ التحريرية', methodology: 'المنهجية', cite: 'كيفية الاستشهاد', licence: 'الترخيص وإعادة الاستخدام',
    contributeText: 'هل لاحظت خطأً، أو تعرف حدثًا أو مصدرًا غير موجود لدينا؟', suggest: 'اقترح حدثًا أو تصحيحًا',
    ownCountry: 'تريد خطًا زمنيًا كهذا لبلدك؟', ownCountryLink: 'الشيفرة متاحة مجانًا على GitHub',
    licensedUnder: 'النصوص مرخّصة بموجب', notCovered: 'الصور والاقتباسات ملك لأصحابها؛ راجع بيانات نسبتها.', privacy: 'الخصوصية وملفات تعريف الارتباط', sourceCode: 'الشيفرة المصدرية (AGPL)', contributors: 'المساهمون والداعمون',
  },
  demoNotice: 'بعض المواد محتوى تجريبي بانتظار المراجعة التحريرية.',
  cookie: {
    text: 'بإذنك، نستخدم ملفات تعريف الارتباط الخاصة بـ Google Analytics لإحصاء الزيارات ومعرفة الصفحات المقروءة. لا يُحمَّل شيء ما لم توافق.',
    privacy: 'الخصوصية وملفات تعريف الارتباط', decline: 'رفض', accept: 'موافقة', label: 'الموافقة على ملفات تعريف الارتباط', settings: 'إعدادات ملفات تعريف الارتباط',
  },
  darkMode: 'الوضع الداكن',
  timeline: {
    label: 'الخط الزمني', present: 'الحاضر', later: 'الأحدث', earlier: 'الأقدم', zoomIn: 'تكبير', zoomOut: 'تصغير', controls: 'أدوات التحكم في الخط الزمني',
    region: 'خط زمني تفاعلي. اسحب أو استخدم مفاتيح الأسهم للتنقل، وزائد وناقص للتكبير والتصغير.', clickToZoom: 'انقر للتكبير', now: 'الحاضر', placeholder: 'نموذج',
  },
  archive: {
    none: 'لم تُنشر أي أحداث بعد.', noMatch: 'لا توجد أحداث مطابقة لهذه المرشّحات.', reset: 'إعادة ضبط المرشّحات',
    periods: 'الحقب التاريخية', zoomPeriod: 'تكبير هذه الحقبة', now: 'الآن',
    searchTitle: 'البحث في الأرشيف', searchPlaceholder: 'ابحث بكلمة أو شخص أو مكان أو سنة',
    more: 'مرشّحات إضافية', fewer: 'مرشّحات أقل', from: 'من سنة', to: 'إلى سنة', period: 'الحقبة', allPeriods: 'كل الحقب',
    actor: 'شخص أو مؤسسة', anyone: 'الجميع',
    match: (n: number, total: number) => `${n} من أصل ${total} تطابق المرشّحات`,
    inArchive: (n: number) => `${arCount(n, { one: 'حدث واحد', two: 'حدثان', few: 'أحداث', many: 'حدثًا' })} في الأرشيف`,
    featured: 'حدث مختار', readFull: 'اقرأ المادة كاملة',
    references: (n: number) => arCount(n, { one: 'مرجع واحد', two: 'مرجعان', few: 'مراجع', many: 'مرجعًا', zero: 'لا مراجع' }),
    browseAll: 'تصفّح كل الأحداث بالترتيب الزمني ←',
  },
  modal: { close: 'إغلاق', later: '→ الأحدث', earlier: 'الأقدم ←', laterLabel: 'الحدث الأحدث', earlierLabel: 'الحدث الأقدم', open: 'فتح الصفحة' },
  event: {
    approximate: '(تاريخ تقريبي)', disputed: 'نقاط خلافية وتفسيرات متباينة', actors: 'الأطراف الرئيسية',
    references: 'المراجع والمصادر', allSources: 'كل المصادر ←', noRefs: 'لم تُرفق مراجع بهذه المادة بعد.',
    source: 'المصدر:', keywords: 'كلمات مفتاحية:', updated: 'آخر تحديث', opensNewTab: '(يُفتح في علامة تبويب جديدة)',
    errorPrompt: 'هل لاحظت خطأً أو لديك مصدر؟', suggest: 'اقترح تصحيحًا',
    citeAs: 'للاستشهاد:', licenceLine: 'النصوص مرخّصة بموجب CC BY 4.0 (creativecommons.org/licenses/by/4.0). ولا تشمل الرخصة الصور والاقتباسات؛ راجع بيانات نسبتها.', imageRights: 'لا تشملها رخصة CC BY 4.0 الخاصة بالموقع.',
    earlier: 'الأقدم ←', later: '→ الأحدث', neighbours: 'الأحداث السابقة واللاحقة',
    viewOnTimeline: 'عرض على الخط الزمني', allEvents: 'كل الأحداث', moreFrom: (p: string) => `المزيد من ${p}`,
    notTranslated: 'لم تُترجم بعد',
    notTranslatedNote: 'لم تُترجم هذه المادة إلى العربية بعد، لذا يُعرض نصها الأصلي بالإنجليزية.',
    partlyTranslated: 'لم يُترجم النص بعد',
    partlyTranslatedNote: 'تُرجم عنوان هذه المادة، أما نصها فما زال يُعرض بالإنجليزية إلى حين ترجمته.',
  },
  badge: {
    placeholder: 'نموذج – ليس حدثًا تاريخيًا', placeholderTitle: 'محتوى تجريبي متخيَّل – ليس حدثًا تاريخيًا',
    review: 'قيد المراجعة التحريرية', reviewTitle: 'بانتظار التحقق التحريري',
    referenced: 'موثّق', referencedTitle: 'رُوجع المحتوى مقابل المراجع المذكورة',
    demo: 'مادة تجريبية', demoTitle: 'مادة تجريبية أولية',
  },
  resourceTypes: { academic: 'دراسات أكاديمية', news: 'أخبار', official: 'وثائق رسمية', un: 'وثائق الأمم المتحدة', book: 'كتب', archive: 'أرشيف', multimedia: 'وسائط متعددة', other: 'أخرى' },
  share: {
    share: 'مشاركة', menu: 'مشاركة هذا الحدث', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط', more: 'خيارات أخرى…', email: 'البريد الإلكتروني',
    text: (title: string, date: string) => `${title} (${date}) – ${SITE.name.ar}`,
  },
  print: 'طباعة', printTitle: 'طباعة أو حفظ بصيغة PDF',
  cite: {
    title: 'كيفية الاستشهاد بهذه المادة', copy: 'نسخ', copied: 'تم النسخ', download: (ext: string) => `تنزيل ملف .${ext}`, style: 'أسلوب الاستشهاد',
    risNote: 'تُفتح ملفات RIS في Zotero وMendeley وEndNote ومعظم برامج إدارة المراجع.',
    button: 'استشهد', open: 'استشهد بهذه المادة', hide: 'إخفاء',
    textOnly: 'نص هذه المادة مرخّص بموجب CC BY 4.0، بخلاف الصور والخرائط والاقتباسات؛ راجع بيانات نسبتها.',
  },
  index: {
    filter: 'تصفية هذه القائمة', filterLabel: 'تصفية قائمة الأحداث',
    count: (n: number) => arCount(n, { one: 'حدث واحد', two: 'حدثان', few: 'أحداث', many: 'حدثًا', zero: 'لا أحداث' }),
    newest: 'الأحدث أولًا ↓', oldest: 'الأقدم أولًا ↑', none: 'لا توجد أحداث مطابقة. جرّب كلمة أخرى.', other: 'أخرى', present: 'الحاضر',
  },
  otd: {
    title: 'في مثل هذا اليوم', none: 'لا أحداث مسجّلة في هذا التاريخ. قريبًا:',
    ago: (n: number) => (n === 1 ? 'قبل سنة' : n === 2 ? 'قبل سنتين' : n % 100 >= 3 && n % 100 <= 10 ? `قبل ${n} سنوات` : `قبل ${n} سنة`),
    tomorrow: 'غدًا', inDays: (n: number) => (n === 2 ? 'بعد يومين' : n % 100 >= 3 && n % 100 <= 10 ? `بعد ${n} أيام` : `بعد ${n} يومًا`),
    shareImage: 'شارك كصورة', story: 'قصة', storyHint: 'إنستغرام، واتساب، فيسبوك', post: 'منشور', postHint: 'إنستغرام، فيسبوك، إكس',
    making: 'جارٍ تجهيز الصورة…', downloaded: 'تم تنزيل الصورة', failed: 'تعذّر إنشاء الصورة. يُرجى المحاولة مرة أخرى.',
    shareDay: 'شارك هذا اليوم', shareNative: 'مشاركة…', copyImage: 'نسخ الصورة', imageCopied: 'تم نسخ الصورة', download: 'تنزيل الصورة',
    copyText: 'نسخ النص', textCopied: 'تم نسخ النص', postTo: 'انشر على', previewAlt: 'معاينة الصورة',
    desktopHint: 'انسخ الصورة ثم الصقها في منشورك. الروابط أدناه تملأ النص والرابط.',
    postText: (date: string, titles: string[]) => `في مثل هذا اليوم، ${date}:\n${titles.join('\n')}`,
  },
  breadcrumb: 'مسار التنقل', crumbTimeline: 'الخط الزمني', crumbEvents: 'كل الأحداث',
  contributors: {
    title: 'المساهمون والداعمون', eyebrow: 'شكر وتقدير',
    intro: 'هذا الأرشيف ثمرة جهود كثيرين، على الإنترنت وخارجه. هؤلاء هم الأشخاص والمؤسسات الذين يبحثون في مواده ويدققونها ويترجمونها ويصححونها، والذين يساندون استمراره.',
    description: `الأشخاص والمؤسسات الذين يبحثون في مواد «${SITE.name.ar}» ويدققونها ويترجمونها ويصححونها، والذين يدعمونه.`,
    statContributors: 'المساهمون', statContributions: 'المساهمات', statTranslations: 'المواد المترجمة',
    jump: 'انتقل إلى',
    groups: {
      team: ['فريق التحرير', 'يكتبون المواد ويراجعونها وينشرونها'],
      translator: ['المترجمون', 'ينقلون الأرشيف إلى القرّاء بالعربية'],
      community: ['مساهمون من المجتمع', 'اقتراحات وتصحيحات ووثائق وأبحاث، على الإنترنت وخارجه'],
      supporter: ['الداعمون', 'أفراد يساعدون على استمرار الأرشيف'],
      partner: ['الشركاء', 'مؤسسات تموّل الأرشيف أو تستضيفه أو تتعاون معه'],
    } as Record<string, [string, string]>,
    offline: 'عمل ميداني', anonymous: (n: number) => `و${arCount(n, { one: 'مساهم واحد', two: 'مساهمان', few: 'مساهمين', many: 'مساهمًا' })} فضّلوا عدم ذكر أسمائهم.`,
    independence: 'الاستقلالية التحريرية.', independenceText: 'لا يملك الداعمون والشركاء أي رأي في ما ينشره الأرشيف أو في طريقة وصف الأحداث. وتخضع كل مادة',
    principles: 'للمبادئ التحريرية', independenceEnd: ' نفسها، أيًّا كان مموّل العمل.',
    join: 'أضف اسمك إلى هذه الصفحة',
    joinSuggest: ['اقترح أو صحّح', 'لاحظت خطأً، أو لديك وثائق أو صور أو ذكريات عن حدث ما؟ تُذكر المساهمات المنشورة هنا إن رغبت.', 'اقترح تصحيحًا (بالإنجليزية)'],
    joinTranslate: ['ترجم', 'تجيد العربية والإنجليزية؟ انضم إلى الفريق الذي ينقل كل مادة إلى القرّاء بالعربية.', 'تطوّع للترجمة'],
    joinSupport: ['ادعم الأرشيف', 'ساعد في تغطية تكاليف الاستضافة والبحث. لا تُذكر أسماء الداعمين إلا بإذنهم.', 'كن داعمًا'],
    translateSubject: 'التطوع للترجمة', supportSubject: `دعم ${SITE.name.ar}`,
    permission: 'لا تظهر الأسماء والصور والروابط إلا بإذن أصحابها. لإضافة اسمك أو تعديل طريقة ظهورك أو حذفه، راسلنا على',
    empty: 'ستُذكر أسماء المساهمين هنا مع نمو الأرشيف.',
    opens: '(يفتح موقعه)',
  },
  errors: {
    notFoundTitle: 'الصفحة غير موجودة', notFoundEyebrow: 'خطأ 404',
    notFoundText: 'هذه الصفحة غير موجودة أو نُقلت. إن وصلت إليها عبر رابط لحدث ما، فربما تغيّر عنوانه أو دُمج في مادة أخرى.',
    didYouMean: 'هل تبحث عن إحدى هذه المواد؟',
    search: 'ابحث في الأرشيف', searchPlaceholder: 'ابحث عن أحداث أو أشخاص أو أماكن أو سنوات…', searchButton: 'بحث',
    goTimeline: 'انتقل إلى الخط الزمني', goEvents: 'تصفّح كل الأحداث',
    report: 'هل تظن أن الرابط معطّل؟', reportLink: 'أخبرنا',
    errorTitle: 'حدث خطأ ما', errorEyebrow: 'خطأ',
    errorText: 'تعذّر تحميل هذه الصفحة. غالبًا ما يكون ذلك مؤقتًا، فيُرجى المحاولة مرة أخرى بعد قليل.',
    retry: 'حاول مرة أخرى', reference: 'المرجع', stillBroken: 'ما زالت المشكلة قائمة؟',
  },
  pages: {
    eventsTitle: 'كل الأحداث بالترتيب الزمني', eventsIntro: 'كل المواد المنشورة في الأرشيف، مصنّفة حسب الحقبة التاريخية.',
    periodCount: (n: number) => arCount(n, { one: 'حدث واحد', two: 'حدثان', few: 'أحداث', many: 'حدثًا', zero: 'لا أحداث' }),
    periodOnTimeline: 'عرض هذه الحقبة على الخط الزمني ←', printable: 'نسخة للطباعة (PDF، بالإنجليزية)',
    periodEvents: 'الأحداث بالترتيب', periodNone: 'لا توجد أحداث منشورة في هذه الحقبة بعد.', otherPeriods: 'حقب أخرى', present: 'الحاضر',
    personKind: 'شخص أو مؤسسة أو جماعة', personEvents: (name: string) => `أحداث ارتبطت بـ${name}`, alsoSpelled: 'تُكتب أيضًا:',
    alongside: 'يظهر إلى جانب', related: 'ذو صلة',
  },
  untranslated: 'لم تُترجم بعد',
};

export const DICTS: Record<Lang, Dict> = { en, ar };
export const t = (lang: Lang | undefined) => DICTS[lang === 'ar' ? 'ar' : 'en'];
export type { Dict };

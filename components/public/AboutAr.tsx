import { SITE } from '@/site.config';
import Link from 'next/link';
import CookieSettingsLink from './CookieSettingsLink';
import { CONTACT_EMAIL, LICENCE } from '@/lib/site';
import { abs } from '@/lib/seo';

/**
 * صفحة «من نحن» بالعربية.
 * Arabic About page: a translation of the English page (app/about/page.tsx) for the
 * editorial team to review. Keep the two in step when either changes.
 */
const NAME: string = SITE.name.ar;

const H2 = ({ id, children }: { id?: string; children: React.ReactNode }) => (
  <h2 id={id} className="mt-12 scroll-mt-24 font-serif text-[26px] font-medium leading-tight">{children}</h2>
);
const P = ({ children }: { children: React.ReactNode }) => <p className="mt-3 text-[16.5px] leading-relaxed text-ink-soft">{children}</p>;
const En = ({ children }: { children: React.ReactNode }) => <span className="text-[12.5px] text-ink-mute"> (بالإنجليزية){children}</span>;

export default function AboutAr() {
  const attribution = `«[عنوان المادة]»، ${NAME} (${SITE.name.en})، ${abs('/ar/events/…')}، مرخّصة بموجب ${LICENCE.name}.`;
  return (
    <>
      <h1 className="mt-5 font-serif text-[36px] font-medium leading-[1.2] sm:text-5xl">من نحن</h1>
      <p className="mt-4 text-[18px] leading-relaxed text-ink">
        «{NAME}» أرشيف تاريخي رقمي مستقل، مكرّس لتوثيق تاريخ ليبيا الحديث واستكشافه. يجمع في منصة واحدة سهلة الوصول أبرز الأحداث
        والشخصيات التاريخية والمصادر الوثائقية، بما يشجّع على التعلّم والبحث وعلى فهم أعمق لماضي ليبيا.
      </p>

      <nav aria-label="في هذه الصفحة" className="mt-6 flex flex-wrap gap-x-5 gap-y-1 border-y border-line py-3 text-sm">
        <a href="#principles" className="text-ink-soft hover:text-ink">المبادئ التحريرية</a>
        <a href="#methodology" className="text-ink-soft hover:text-ink">المنهجية</a>
        <a href="#cite" className="text-ink-soft hover:text-ink">كيفية الاستشهاد</a>
        <a href="#licence" className="text-ink-soft hover:text-ink">الترخيص وإعادة الاستخدام</a>
        <a href="#privacy" className="text-ink-soft hover:text-ink">الخصوصية وملفات تعريف الارتباط</a>
        <a href="#contact" className="text-ink-soft hover:text-ink">التصحيحات والتواصل</a>
        <a href="#open-source" className="text-ink-soft hover:text-ink">مصدر مفتوح</a>
      </nav>

      <H2 id="principles">المبادئ التحريرية</H2>
      <P>يسعى الأرشيف إلى أن يكون مرجعًا تاريخيًا موثوقًا، لا منبرًا للآراء السياسية.</P>
      <ul className="mt-4 space-y-3 text-[16px] leading-relaxed text-ink-soft">
        <li><strong className="font-medium text-ink">الحياد.</strong> تُوصف الأحداث بعبارات محايدة، دون الانحياز إلى أي طرف في الخلافات السياسية أو التاريخية.</li>
        <li><strong className="font-medium text-ink">الفصل بين الوقائع والتفسيرات.</strong> حين تكون الوقائع أو دلالاتها موضع خلاف، يُذكر ذلك في قسم مستقل بعنوان «نقاط خلافية» ضمن المادة، مع مصادر لوجهات النظر المختلفة.</li>
        <li><strong className="font-medium text-ink">مصادر للمعلومات المهمة.</strong> تذكر كل مادة المراجع التي تعتمد عليها، مع روابط حيثما توفّرت.</li>
        <li><strong className="font-medium text-ink">الدقة في التواريخ.</strong> حين يكون التاريخ غير مؤكد أو مختلفًا عليه، يُشار إلى أنه تقريبي أو يُذكر الشهر أو السنة فقط، ولا يُقدَّم أبدًا على أنه دقيق.</li>
        <li><strong className="font-medium text-ink">لا شيء مختلَق.</strong> لا تُختلق الأحداث أو التواريخ أو الأشخاص أو المراجع، ولا تُقدَّم المعلومات غير المتحقَّق منها على أنها حقائق ثابتة.</li>
      </ul>
      <P>تحمل كل مادة واحدة من ثلاث علامات:</P>
      <dl className="mt-3 grid gap-2 text-[15px] sm:grid-cols-[11rem_minmax(0,1fr)]">
        <dt><span className="inline-flex rounded-full bg-pine-soft px-2.5 py-0.5 text-[13px] font-medium text-pine">موثّق</span></dt>
        <dd className="text-ink-soft">رُوجعت مقابل المراجع المذكورة في المادة.</dd>
        <dt><span className="inline-flex rounded-full bg-olive-soft px-2.5 py-0.5 text-[13px] font-medium text-olive">قيد المراجعة التحريرية</span></dt>
        <dd className="text-ink-soft">منشورة، لكنها لا تزال قيد التحقق أو بانتظار مصادر أوفى.</dd>
        <dt><span className="inline-flex rounded-full bg-oxblood-soft px-2.5 py-0.5 text-[13px] font-medium text-oxblood">نموذج</span></dt>
        <dd className="text-ink-soft">محتوى تجريبي يوضّح طريقة عمل الأرشيف، وليس حدثًا تاريخيًا.</dd>
      </dl>

      <H2 id="methodology">المنهجية</H2>
      <P>
        تُرتَّب الأحداث زمنيًا وتُوثَّق بالاعتماد على السجلات التاريخية والدراسات الأكاديمية والوثائق الرسمية ومصادر إعلامية موثوقة.
        وتهدف المنصة إلى الحفاظ على الدقة التاريخية، والتمييز بين الوقائع الموثّقة والتفسيرات الخلافية، وتقديم المراجع حيثما أمكن.
      </P>
      <P>
        تُصنَّف المصادر في كل مادة حسب نوعها: دراسات أكاديمية، وأخبار وأرشيفات تاريخية، ووثائق حكومية رسمية، ووثائق الأمم المتحدة،
        وكتب، وصور أو تسجيلات مرئية. وتُراجَع المواد وتُحدَّث كلما ظهرت أدلة جديدة، وتُظهر كل مادة تاريخ آخر تحديث لها. وتُجمع المراجع
        كلها في{' '}
        <Link href="/sources" className="text-oxblood underline underline-offset-2">مكتبة المصادر</Link><En>{''}</En>.
      </P>
      <P>
        يترجم فريقنا التحريري المواد إلى العربية ويراجعها قبل نشرها. وما لم تُترجم المادة بعد، يُعرض نصها الإنجليزي الأصلي مع إشارة
        «لم تُترجم بعد». أسماء المراجع تبقى بلغتها الأصلية.
      </P>

      <H2 id="cite">كيفية الاستشهاد</H2>
      <P>تنتهي كل صفحة حدث باستشهاد جاهز يمكنك نسخه. والصيغة العامة هي:</P>
      <p className="mt-3 rounded-lg border border-line bg-tint p-4 text-[15px] text-ink">
        «عنوان المادة». {NAME}. آخر تعديل [التاريخ]. تاريخ الاطلاع [التاريخ]. <span dir="ltr">{abs('/ar/events/…')}</span>.
      </p>

      <H2 id="licence">الترخيص وإعادة الاستخدام</H2>
      <P>
        ما لم يُذكر خلاف ذلك، فإن النصوص المكتوبة لموقع «{NAME}» (أوصاف الأحداث والملخصات وملاحظات النقاط الخلافية) مرخّصة بموجب{' '}
        <a href={LICENCE.url} rel="license noopener" target="_blank" className="text-oxblood underline underline-offset-2">رخصة المشاع الإبداعي: نَسب المصنَّف 4.0 دولي ({LICENCE.name})</a>.
      </P>
      <P>وهذا يعني أنه يحق لك نسخها ومشاركتها وترجمتها وتعديلها لأي غرض، بما في ذلك الأغراض التجارية، بشرط أن:</P>
      <ul className="mt-3 list-disc space-y-1.5 ps-6 text-[16px] text-ink-soft">
        <li>تنسب العمل إلى «{NAME}» وتضع رابطًا إلى المادة التي استخدمتها؛</li>
        <li>تضع رابطًا إلى الرخصة؛</li>
        <li>توضّح إن كنت قد أجريت أي تعديل؛</li>
        <li>لا توحي بأن «{NAME}» يؤيّدك أو يؤيّد استخدامك.</li>
      </ul>
      <P>
        وينطبق ذلك أيضًا على مجموعة البيانات التي يمكنك{' '}
        <Link href="/data" className="text-oxblood underline underline-offset-2">تنزيلها بصيغة CSV</Link><En>{''}</En>.
      </P>
      <P>وتكون الإشارة المناسبة على هذا النحو:</P>
      <p className="mt-3 rounded-lg border border-line bg-tint p-4 text-[15px] text-ink">{attribution}</p>
      <P>
        <strong className="font-medium text-ink">ما لا تشمله هذه الرخصة:</strong> الاقتباسات والصور والوثائق وغيرها من المواد العائدة
        لأطراف أخرى، بما في ذلك كل ما في المواقع التي نُحيل إليها. فهذه ملك لمؤلفيها وناشريها وتخضع لشروطهم. ولا يجوز استخدام اسم
        «{NAME}» للإيحاء بالتأييد.
      </P>
      <P>
        يُقدَّم الأرشيف لأغراض التعلّم والبحث. ونحن نبذل جهدنا لضمان الدقة، لكن لا يمكننا أن نضمن اكتمال كل مادة أو خلوّها من الأخطاء،
        لذا يُرجى الرجوع إلى المصادر المذكورة في كل ما هو مهم. وإن لم تكن متأكدًا من أن استخدامك مشمول بالرخصة، فراسلنا.
      </P>

      <H2 id="privacy">الخصوصية وملفات تعريف الارتباط</H2>
      <P>لا يعرض «{NAME}» إعلانات، ولا يتطلب حسابات للزوار، ولا يبيع البيانات الشخصية أو يشاركها.</P>
      <ul className="mt-3 list-disc space-y-1.5 ps-6 text-[16px] text-ink-soft">
        <li>
          <strong className="font-medium text-ink">إحصاءات الزيارات بموافقتك فقط.</strong> إذا نقرت «موافقة» في شريط ملفات تعريف
          الارتباط، نستخدم Google Analytics (عبر Google Tag Manager) لإحصاء الزيارات ومعرفة الصفحات المقروءة، وتضع Google ملفات تعريف
          ارتباط لهذا الغرض. وإذا رفضت، لا تُحمَّل أي نصوص برمجية أو ملفات تعريف ارتباط خاصة بالإحصاءات.
        </li>
        <li>
          <strong className="font-medium text-ink">يُحفظ اختيارك</strong> في متصفحك، ويمكنك تغييره في أي وقت:{' '}
          <CookieSettingsLink className="text-oxblood underline underline-offset-2" />.
        </li>
        <li>
          <strong className="font-medium text-ink">الاستضافة.</strong> يُقدَّم الموقع عبر Cloudflare ويُخزَّن محتواه لدى Supabase. وكأي
          مزوّد استضافة، يعالجان بيانات تقنية مثل عناوين IP لتقديم الموقع وحمايته.
        </li>
        <li>
          <strong className="font-medium text-ink">الوضع الفاتح أو الداكن واللغة.</strong> إذا غيّرت المظهر، يُحفظ اختيارك في متصفحك
          (التخزين المحلي) ليتذكّره الموقع. وهو ليس ملف تعريف ارتباط ولا يُرسَل إلينا أبدًا.
        </li>
        <li>
          <strong className="font-medium text-ink">تنزيل البيانات.</strong> حين{' '}
          <Link href="/data" className="text-oxblood underline underline-offset-2">تطلب مجموعة البيانات</Link><En>{''}</En>، نحتفظ بالاسم
          والبريد الإلكتروني والصفة والجهة والبلد والغرض التي تزوّدنا بها، لنعرف من يستخدم الأرشيف، ولنبلغك، إن طلبت ذلك، بالتحديثات
          الكبيرة. ولا نستخدمها لأي غرض آخر. راسلنا إن أردت حذف بياناتك.
        </li>
        <li>
          <strong className="font-medium text-ink">الاقتراحات والرسائل.</strong> ما ترسله عبر نموذج الاقتراحات أو بالبريد الإلكتروني
          يُستخدم فقط لمراجعة اقتراحك والرد عليك. ولا يُنشر بريدك الإلكتروني أبدًا، ولا يُذكر اسمك إلا بإذنك. وتصلنا رسائل النموذج عبر
          Resend، وهي خدمة بريد إلكتروني.
        </li>
      </ul>

      <H2 id="contact">التصحيحات والتواصل</H2>
      <P>
        التاريخ حوار مستمر. إن لاحظت خطأً، أو كانت لديك أدلة تاريخية إضافية، أو أردت اقتراح حدث أو مصدر، فإننا نرحّب بمساهمتك. تواصل
        معنا لإرسال التصحيحات أو التوصيات أو الملاحظات.
      </P>
      <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link href="/suggest" className="btn-primary !px-5 !py-2.5">اقترح حدثًا أو تصحيحًا (بالإنجليزية)</Link>
        <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="border-b border-oxblood/30 text-[17px] font-medium text-oxblood hover:border-oxblood">{CONTACT_EMAIL}</a>
      </p>
      <P>نشكر الأشخاص والمؤسسات الذين يبحثون في الأرشيف ويترجمونه ويصححونه ويدعمونه في صفحة <Link href="/ar/contributors" className="text-oxblood underline underline-offset-2">المساهمون والداعمون</Link>.</P>

      <H2 id="open-source">أنشئ خطًا زمنيًا لبلدك</H2>
      <P>
        الشيفرة البرمجية لـ«{NAME}» مفتوحة المصدر. يمكن لأي شخص استخدامها مجانًا لبناء خط زمني موثّق ومحايد وثنائي اللغة لتاريخ بلد
        آخر، مع لوحة التحرير نفسها وأدوات الترجمة والبيانات المفتوحة. وهي منشورة بموجب رخصة GNU AGPL-3.0؛ يُرجى أن تمنح موقعك اسمًا
        وشعارًا خاصين به.
      </P>
      <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <a href={`${SITE.sourceCodeUrl}#start-your-own-country-timeline`} target="_blank" rel="noopener" className="btn-ghost !px-5 !py-2.5 inline-flex items-center gap-2">
          <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
          احصل على الشيفرة من GitHub (بالإنجليزية)
        </a>
      </p>
      <p className="mt-10 text-sm"><Link href="/ar" className="text-ink-soft hover:text-ink">→ العودة إلى الخط الزمني</Link></p>
    </>
  );
}

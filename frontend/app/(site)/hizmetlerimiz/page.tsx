import PageHero from '@/components/ui/PageHero'
import SectionHeader from '@/components/ui/SectionHeader'
import JsonLd from '@/components/ui/JsonLd'
import ServiceCard from '@/components/ui/ServiceCard'
import { buildMetadata } from '@/lib/seo'
import { buildBreadcrumbSchema } from '@/lib/schema'
import { getServicesByCategory, SERVICE_CATEGORIES } from '@/lib/services'

export const metadata = buildMetadata({
  title: 'Hizmetlerimiz | Temizlik ve GES Bakımı | New Temizlik',
  description: 'Soma ve Manisa çevresinde ev, iş yeri ve kurum temizliği; Türkiye genelinde güneş paneli temizliği, GES bakımı ve temizlik robotu satışı.',
  canonical: '/hizmetlerimiz',
  imageAlt: 'New Temizlik temizlik ve GES bakım hizmetleri logosu',
})

const breadcrumbSchema = buildBreadcrumbSchema([
  { name: 'Ana Sayfa', path: '/' },
  { name: 'Hizmetlerimiz', path: '/hizmetlerimiz' },
])

const cleaningGroups = [
  {
    title: 'Ev ve Yaşam Alanları',
    slugs: ['ev-temizligi', 'villa-temizligi', 'apartman-site-temizligi', 'koltuk-yikama'],
  },
  {
    title: 'İş Yeri ve Ticari Alanlar',
    slugs: ['ofis-is-yeri-temizligi', 'magaza-temizligi', 'banka-temizligi', 'avm-temizligi'],
  },
  {
    title: 'Kurum ve Tesisler',
    slugs: ['fabrika-temizligi', 'okul-temizligi', 'saglik-kurulusu-temizligi'],
  },
  {
    title: 'Özel İşler',
    slugs: ['insaat-sonrasi-temizlik', 'dis-cephe-cam-temizligi'],
  },
]

// Temizlik önce: eski .com.tr'nin /hizmetler trafiği 301 ile buraya gelecek ve
// temizlik arıyor. Yayında hizmeti olmayan bölüm hiç gösterilmez.
const sections = [
  {
    category: 'temizlik' as const,
    title: 'Ev, İş Yeri ve Kurum Temizliği',
    lead: 'Soma ve Manisa çevresinde ev, iş yeri ve kurumlar için profesyonel temizlik hizmetleri sunuyoruz. Türkiye genelindeki büyük kurumsal işler için bizimle iletişime geçin.',
    gridClass: 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
  },
  {
    category: 'ges' as const,
    title: 'GES Bakım ve Panel Temizlik Hizmetleri',
    lead: 'Güneş enerji santrallerinde panel temizliği, bakım ve performans takibi hizmetleri sunuyoruz.',
    gridClass: 'sm:grid-cols-2 lg:grid-cols-4',
  },
]
  .map((section) => ({ ...section, services: getServicesByCategory(section.category) }))
  .filter((section) => section.services.length > 0)

const cleaningServices = sections.find((section) => section.category === 'temizlik')?.services ?? []
const cleaningServicesBySlug = new Map(cleaningServices.map((service) => [service.slug, service]))
const groupedCleaningServices = cleaningGroups.map(({ title, slugs }) => ({
  title,
  services: slugs.map((slug) => cleaningServicesBySlug.get(slug)).filter((service) => service !== undefined),
})).filter(({ services }) => services.length > 0)
const groupedCleaningSlugs = new Set(cleaningGroups.flatMap(({ slugs }) => slugs))
const ungroupedCleaningServices = cleaningServices.filter((service) => !groupedCleaningSlugs.has(service.slug))

export default function HizmetlerimizPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema} />

      <PageHero
        title="Hizmetlerimiz"
        image="panel-bg.webp"
        breadcrumbs={[
          { label: 'Ana Sayfa', path: '/' },
          { label: 'Hizmetlerimiz' },
        ]}
      />

      {sections.map((section, index) => (
        <section
          key={section.category}
          id={SERVICE_CATEGORIES[section.category].anchor}
          className="scroll-mt-20 md:scroll-mt-28"
          style={{ background: index % 2 === 0 ? 'var(--bg-alt)' : 'var(--bg-body)', padding: '80px 0' }}
        >
          <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12">

            <div className="text-center mb-14 max-w-2xl mx-auto">
              <SectionHeader
                eyebrow={SERVICE_CATEGORIES[section.category].label}
                title={section.title}
                lead={section.lead}
              />
            </div>

            {section.category === 'temizlik' ? (
              <div className="flex flex-col gap-14">
                {groupedCleaningServices.map(({ title, services }) => (
                  <div key={title}>
                    <div className="mb-6 flex items-center gap-4">
                      <h3 className="section-heading min-w-0 wrap-break-word text-xl sm:text-2xl">{title}</h3>
                      <span aria-hidden="true" className="h-px min-w-4 flex-1 bg-[var(--border-subtle)]" />
                    </div>
                    <div className={`grid gap-7 ${section.gridClass}`}>
                      {services.map((service) => (
                        <ServiceCard key={service.slug} service={service} />
                      ))}
                    </div>
                  </div>
                ))}
                {ungroupedCleaningServices.length > 0 && (
                  <div className={`grid gap-7 ${section.gridClass}`}>
                    {ungroupedCleaningServices.map((service) => (
                      <ServiceCard key={service.slug} service={service} />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className={`grid gap-7 ${section.gridClass}`}>
                {section.services.map((service) => (
                  <ServiceCard key={service.slug} service={service} />
                ))}
              </div>
            )}

          </div>
        </section>
      ))}
    </>
  )
}

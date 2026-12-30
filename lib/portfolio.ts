import { existsSync } from 'node:fs'
import path from 'node:path'
import { media } from './media'
import { type Config } from './model'
import { photos } from './photos'
import { demo, local } from './store'
import demoFiles from './demo-files.json'

export type Look = {
  id: string
  photo: string
  caption: string
  ta: string
  group: string
  video?: string
}
// Reel stills use the same approval as the parent post.
const sequences: Record<string, string> = {
  cut: 'CjdElA2pw8M C3kVPKrPfWz C4-IIgKSLCq C4fl2vDyc67 C5IyYs1sE13 C6GHtJWi17T',
  fade: 'CjVokTYJ435 C32UvcHMJz1 C5qej90SX0k CppgtfGJx9I C4fIEQASOC- C5P8oNgMAIw',
  under: 'CjVoGx3Ja7x C5IyYs1sE13 C4DIga7y_5V C4-IIgKSLCq C4fl2vDyc67 C5YBmPySNdv',
  quiff: 'C5IyYs1sE13 CjdElA2pw8M C6GHtJWi17T CjVoGx3Ja7x C4-IIgKSLCq C3kVPKrPfWz',
  texture: 'C6lefbfCJ0T C5P8oNgMAIw C4fl2vDyc67 C3kVPKrPfWz C5xlLd3iDth C58ZK4kiMpP',
  design: 'CjFw3p5JU4U C3Zf5PxP-gq CvH3sP1J2XA C3xFQ0_yZuv C4fIEQASOC- C5qej90SX0k',
  mullet: 'DBT2_5JSHMI C58ZK4kiMpP C4dFAy0STKe C34g_B9S_cy C6GHtJWi17T C3IWA-zIJQR',
  beard: 'C5gCcV7Smzh C501dZvCUt0 C317QNlyTpO C4pTCH2STL9 C3cXGuIvCyI C4DilMysgwr',
  trim: 'C317QNlyTpO C4pTCH2STL9 C4Nz4U5SjY3 C5aSlhpycBR C32UvcHMJz1 CppgtfGJx9I',
  moustache: 'CpXo9Y4peeT C4AB_U2y8ns C4DilMysgwr C3cXGuIvCyI CxSbWYoM2Hb C4Nz4U5SjY3',
  massage: 'C8cSeGNy1Cq C6GfeMxyJYv C5df2nhymg9 C42LolhyHPZ C4dFAy0STKe C3IWA-zIJQR',
  wash: 'C4dFAy0STKe C42LolhyHPZ C6GfeMxyJYv C8cSeGNy1Cq C3IWA-zIJQR C6GHtJWi17T',
  spa: 'C6GfeMxyJYv C5df2nhymg9 C5K2hvKiApZ C8cSeGNy1Cq C42LolhyHPZ C4dFAy0STKe',
  highlights: 'C4NbA0myx_7 CqdY7iNpmeC Cxm6hGFS6V4 CjFwsgQpjVl CpPfFrAJNOl C4vAxeRScgH',
  colour: 'CpPfFrAJNOl C4gRnKvy2nz CqdY7iNpmeC C4vAxeRScgH C4NbA0myx_7 Cxm6hGFS6V4',
  facial: 'C3FzbCbPZZl C48GQ5LSEYV CtM-nRuAHJb C2zhIwdSAT5 C3ue1MlyLdR CsBVByRp9Xt',
  cleanup: 'C48GQ5LSEYV C2zhIwdSAT5 C3ue1MlyLdR C3FzbCbPZZl CsBVByRp9Xt CtM-nRuAHJb',
  hd: 'DHlITFmirmt DOWDMB6DOJP CsBVByRp9Xt DHlITFmirmt.7 DOIDmFwk4ZP DHlITFmirmt.1',
  wedding: 'DOWDMB6DOJP DHlITFmirmt.1 C3kVPKrPfWz DHlITFmirmt C4DilMysgwr DOIDmFwk4ZP',
  reception: 'DHlITFmirmt.7 DOIDmFwk4ZP DHlITFmirmt.1 CsBVByRp9Xt DHlITFmirmt DOWDMB6DOJP',
}

export function portfolioFile(file: string) {
  if (!/^[\w-]{11}\.(?:[17]\.)?(webp|mp4)$/.test(file)) return
  const full = path.join(/* turbopackIgnore: true */ process.cwd(), 'salon-photos', 'demo', file)
  if (existsSync(full)) return full
}

// Serve the selected assets directly from the CDN, including range requests for large videos.
const bundled = new Set(demoFiles)
function source(file: string) {
  if (bundled.has(file)) return '/portfolio/' + file
  if (local && portfolioFile(file)) return '/api/portfolio/' + file
}

export function portfolio(c: Config) {
  const looks: Look[] = []
  for (const item of media) {
    if (!local && !demo && !c.approved.includes(item.id)) continue
    const photo = source(item.id + '.webp')
    if (!photo) continue
    looks.push({
      id: item.id,
      photo,
      caption: item.en,
      ta: item.ta,
      group: item.group,
      video: source(item.id + '.mp4'),
    })
  }
  const sources = new Map(looks.map((look) => [look.id, look.photo]))
  for (const frame of ['DHlITFmirmt.1', 'DHlITFmirmt.7']) {
    const still = source(frame + '.webp')
    if (sources.has(frame.split('.')[0]) && still) sources.set(frame, still)
  }
  // The page receives a clone, so these choices never overwrite owner settings.
  for (const service of c.services) {
    if (service.id === 'bridal') {
      // The kit and studio are authentic. Never label a groom's portrait as bridal work.
      const slides = [service.photo, sources.get('CtM-nRuAHJb'), photos.main?.photo].filter(
        (v): v is string => !!v,
      )
      service.slides = [...new Set(slides)]
      service.photo = service.slides[0] || ''
      continue
    }
    const key = service.group === 'hair-treatment' ? 'haircare' : service.group
    const urls = [
      service.photo,
      photos[key]?.photo,
      ...(sequences[service.id] || '').split(' ').map((id) => sources.get(id)),
      ...c.gallery.filter((item) => item.group === service.group).map((item) => item.photo),
      ...looks.filter((item) => item.group === service.group).map((item) => item.photo),
    ].filter((v): v is string => !!v)
    const slides = [...new Set(urls)].slice(0, 6)
    service.photo = slides[0] || ''
    service.slides = slides
  }
  return looks
}

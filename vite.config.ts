import { defineConfig, loadEnv, type HtmlTagDescriptor, type Plugin } from 'vite'
import { CHAR_IDS, CHARS } from './src/fighters'

const DESC = '四隻像素風倉鼠一對一對打！免費、免下載、免註冊，打開瀏覽器就能玩。用鍵盤或手機觸控使出瓜子飛彈和滾球衝撞，在闖關模式找出是誰偷了過冬的瓜子。'
const PAGES = ['', 'guide.html']

/** 介紹頁的角色段落直接用遊戲資料產生，招式改了頁面就跟著改 */
const roster = () => CHAR_IDS.map(id => {
  const c = CHARS[id], row = (name: string, key: string, info: string) => `<tr><th scope="row">${name}</th><td>${key}</td><td>${info}</td></tr>`
  return `<article class="char" id="${id}">
        <img src="/hamsters/${id}.png" width="352" height="352" alt="${c.name}，${c.type}型的像素風倉鼠" loading="lazy" />
        <div><h3>${c.name}<small>${c.type}型</small></h3><p>${c.blurb}</p>
        <table><thead><tr><th scope="col">招式</th><th scope="col">按法</th><th scope="col">效果</th></tr></thead><tbody>
          ${row(c.moves.spA.name, '特殊鍵', c.moveInfo.spA)}
          ${row(c.moves.spB.name, '↓＋特殊鍵', c.moveInfo.spB)}
          ${row(c.moves.super.name, '氣滿時 必殺鍵', c.moveInfo.super)}
        </tbody></table></div>
      </article>`
}).join('\n      ')

/** 搜尋與分享資訊。需要完整網址的部分，有設定 SITE_URL 才會產生 */
function seo(site: string): Plugin {
  const abs = (p: string) => new URL(p, site).href
  return {
    name: 'seo',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const guide = ctx.path.endsWith('guide.html'), tags: HtmlTagDescriptor[] = []
        const meta = (property: string, content: string) => tags.push({ tag: 'meta', attrs: { property, content }, injectTo: 'head' })
        if (site) {
          const url = abs(guide ? PAGES[1] : PAGES[0])
          tags.push({ tag: 'link', attrs: { rel: 'canonical', href: url }, injectTo: 'head' })
          meta('og:url', url)
          meta('og:image', abs('share.png'))
          meta('og:image:width', '1200'); meta('og:image:height', '630')
          meta('og:image:alt', '倉鼠快打：四隻像素風倉鼠站在滾輪道場裡')
        }
        if (!guide) tags.push({
          tag: 'script', attrs: { type: 'application/ld+json' }, injectTo: 'head',
          children: JSON.stringify({
            '@context': 'https://schema.org', '@type': ['VideoGame', 'WebApplication'],
            name: '倉鼠快打', description: DESC, inLanguage: 'zh-Hant', genre: '格鬥遊戲', playMode: 'SinglePlayer',
            applicationCategory: 'GameApplication', gamePlatform: ['網頁瀏覽器', '手機瀏覽器'], operatingSystem: 'Any', browserRequirements: '需要 JavaScript',
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'TWD' },
            ...(site ? { url: abs(''), image: abs('share.png') } : {}),
          }),
        })
        return { html: html.replaceAll('%DESC%', DESC).replace('<!--roster-->', roster), tags }
      },
    },
    generateBundle() {
      if (!site) { this.warn('沒有設定 SITE_URL，所以沒有產生 sitemap.xml、robots.txt、標準網址和分享圖網址'); return }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${abs('sitemap.xml')}\n` })
      this.emitFile({
        type: 'asset', fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(p => `  <url><loc>${abs(p)}</loc></url>`).join('\n')}\n</urlset>\n`,
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const url = loadEnv(mode, process.cwd(), 'SITE_').SITE_URL ?? ''
  return {
    // 相對路徑：放在網域根目錄或子資料夾都能跑
    base: './',
    plugins: [seo(url && !url.endsWith('/') ? `${url}/` : url)],
    build: { rolldownOptions: { input: ['index.html', 'guide.html'] } },
  }
})

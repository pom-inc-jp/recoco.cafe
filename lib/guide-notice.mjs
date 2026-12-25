// =================================================================
// guide-notice.mjs　営業日のお知らせを、過ごし方ガイドの冒頭に期間限定で出す
//
// お知らせ（src/_data/news.json）の記事に guide を書くと、from の日から until の日まで（日本時間）、
// 全ガイドの冒頭と「営業時間」の下に自動で出て、until を過ぎると自動で消える。
//   "guide": [{ "from": "2026-12-24", "until": "2026-12-28", "label": "冬休み期間", "text": "…" }]
// stores（例 ["shibuya"]）を書くと、その店の記事だけに出す。省略すると全部の記事に出す。
// 切り替わりは毎日3時台の自動書き出し。書き出しが遅れても、期限切れは guide.js が画面で消す。
// 確認したい日があるときは SITE_DATE=2026-12-29 node build.mjs --serve
// =================================================================
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const at = (d, time) => new Date(`${d}T${time}+09:00`).getTime();
const isDay = (d) => DAY.test(d || '') && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;

/** お知らせから guide を取り出し（外向きのデータには残さない）、いま出すものだけを返す */
export function takeNotices(news, now, storeIds = []) {
  const today = process.env.SITE_DATE ? at(process.env.SITE_DATE, '12:00:00') : now;
  if (Number.isNaN(today)) throw new Error('SITE_DATE は 2026-12-29 の形で書く');
  const out = [];
  for (const n of news) {
    const list = n.guide;
    delete n.guide;
    if (list === undefined) continue;
    const fail = (m) => { throw new Error(`お知らせ「${n.title}」の guide: ${m}`); };
    if (!Array.isArray(list)) fail('[ ] で囲んで書く');
    for (const g of list) {
      let ok = false;
      try { ok = isDay(g.from) && isDay(g.until); } catch { /* ない日付 */ }
      if (!ok) fail('from と until は 2026-12-24 の形で、ある日付を書く');
      if (g.from > g.until) fail('until が from より前になっている');
      if (!g.label || !g.text) fail('label と text を書く');
      for (const s of g.stores || []) if (!storeIds.includes(s)) fail(`stores は ${storeIds.join(' / ')} のどれか`);
      if (today >= at(g.from, '00:00:00') && today <= at(g.until, '23:59:59')) {
        out.push({ ...g, href: n.hasPage === false ? '' : `/news/${n.id}/` });
      }
    }
  }
  return out.sort((a, b) => (a.until < b.until ? -1 : 1));
}

/** ガイドの記事と一覧の本文に差し込む */
export function putNotices(html, notices, esc) {
  const cls = (html.match(/class="guide-page ([^"]*)"/) || [])[1] || '';
  const list = notices.filter((g) => !g.stores || g.stores.some((s) => cls.split(' ').includes(PAGE_CLASS[s] || s)));
  if (!list.length) return html;
  // 日付の途中で改行させない
  const line = (t) => esc(t).replace(/\d{1,2}月\d{1,2}日(?:（[^）]{1,3}）)?/g, '<span class="nb">$&</span>');
  const bar = `<aside class="gnotice" aria-label="営業日のお知らせ">${list.map((g) => `<p data-until="${g.until}"><b>${esc(g.label)}</b><span>${line(g.text)}${g.href ? `<a href="${g.href}">くわしく見る</a>` : ''}</span></p>`).join('')}</aside>`;
  const rows = list.map((g) => `<div data-until="${g.until}"><dt>${esc(g.label)}</dt><dd>${esc(g.text)}</dd></div>`).join('');
  if (!html.includes('</nav>')) throw new Error('ガイドにパンくずがないため、営業日のお知らせを出せません');
  return html.replace('</nav>', () => `</nav>${bar}`)
    .replace(/<dt>営業時間<\/dt><dd>.*?<\/dd><\/div>/s, (m) => m + rows);
}
// 店の id と、ガイドのページに付けている class の対応
const PAGE_CLASS = { shimokita: 'shimokitazawa' };

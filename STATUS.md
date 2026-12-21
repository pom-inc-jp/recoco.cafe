# いまの状況（recoco.cafe）

新しいチャットで作業を始めるときは、まずこのファイルを読む。作業が終わったら、この表を最新に書き換える。

最終更新：2026-12-21

## トップ・ガイドのフォント
src/assets/fonts の WOFF2 は公開ページとガイド原稿に使う文字を含む。未収録の文字は端末の書体で表示。文字追加時は原稿から文字集合を作り、@expo-google-fonts の同じウェイトの TTF を pyftsubset --no-hinting と wawoff2 で再圧縮する。ファイル名の版と src/assets/fonts/local-v1.css の参照、src/_partials/localFonts.html のCSSの版を合わせて更新し、OFL を残す。

## 過ごし方ガイド（第3版）

第3版を /guide/ に追加。お知らせ・RSSとは別管理。記事内のリンクはサイト内のみ。人物の動きが伝わる短い無音動画を追加。動画は /guide-video-v3/ と /guide-video-v4/ に分けて配置。渋谷の著名人来店の記述は掲載確認まで保留。

## 公開の状態

| 項目 | 状態 |
| --- | --- |
| 本番 | 2026年11月に WordPress から切り替えて公開中。`RECOCO_LIVE` が true（2026-12-07 から）で、`main` に入るたび、と毎日 3:20（日本時間）に反映 |
| 公開のしくみ | site-tools の共通ワークフロー（`deploy-static.yml@v1`）。接続情報は組織の Secrets |
| 残すもの | `recoco_movie_app/` など `_movie_app` で終わるフォルダ、`movie/`・`movie_app/`、mp4 の入ったフォルダ、`.well-known/`、`wp-content/uploads/`、`google*.html`・`BingSiteAuth.xml`、`.user.ini` |
| ページ | トップ・`/menu/`（日英）・`/news/`・`/shooting/`・`/gallery/`・`/voice/`・`/en/` |
| お知らせ | 50件（最新は 2026-12-07「RECOCO渋谷・下北沢 年末年始休業のお知らせ」（id `2026winter`。渋谷・下北沢で別々だった2件を1件にまとめた。旧 URL `/news/2026winter-shimokita/`・`/news/20261126-shibuya-new-year-holiday/` は削除。カレンダーは `src/assets/img/news/20261121-shimokita-calendar.webp`、PC 330px・スマホ 260px。日英、休業明け以降も残す）。ほかに 2026-11-26「RECOCO渋谷 12月1日（火）短縮営業のお知らせ」（カレンダーは `src/assets/img/news/20261126-shibuya-dec1-calendar.webp`）。`src/assets/img/news/20261126-shibuya-calendar.webp` は使っていない。`/news.json` を公開し、announce 以外を pom-inc.co.jp が取り込む（`newsSources` 追加済み） |
| 計測 | GTM `GTM-5FQ27XG8`（旧サイトの Site Kit と同じコンテナ）。`link_click`・`click_cta` を dataLayer に送る |

## やりかけ・次にやること

- [ ] Search Console でサイトマップ `https://recoco.cafe/sitemap.xml` を送信する（済んでいたらこの行を消す）
- [ ] ソニー公式グッズ（2026-05）・FREAK’S STORE（2025-09）のお知らせは日が分からず月だけ。分かったら news.json の `date` を日まで書く（コラボのカードの日付も自動で変わる）
- [ ] 渋谷店の個室の写真ができたら、`stores` の `privateRoom.photo` に書く

## 決めたこと

- アクセスは渋谷店「渋谷駅C1出口から徒歩4分」、下北沢店「下北沢駅東口から徒歩2分」
- 撮影・取材・コラボのご相談はメールで受ける（Instagram の DM では受けない）
- 渋谷店の個室の追加料金は金額を書かない
- 英語ページには営業日のお知らせ以外のお知らせ・コラボ・撮影・お客さまの声を出さない
- 本番に関わる変更は、プルリクエストを出して管理者の承認後にマージする
- 店舗・アクセスの店舗ごとの表に「席」の行は出さない（席の案内は「楽しみ方」と「ご利用案内」に書く。渋谷店の個室は店名の帯の「個室あり」で示す）

- 2026-11-20：お知らせの画像は、`img` に `width`（PC）・`widthSp`（スマホ）を書くと 4:3 に切り抜かずにその幅で出せる（セルフォト・CASSEと同じ）。受け取った画像は縮小・圧縮しない。差し替えるときはファイル名を変える

- コラボのカード（トップ・撮影ページ）の日付は、リンク先のお知らせの投稿日（`date`）から自動で入れる。site.json に日付を二重に書かない
- 店舗・アクセスの2店舗は subgrid で段をそろえ、表の行数が違っても地図とボタンの上辺がそろうようにする
- リンクに下線は付けない（マウスを重ねると赤くなる）。文字だけのリンク（フッター・パンくず）には線の矢印を添える（サイト内は →、外のサイトとメールは ↗、パンくずは ←）。例外はヘッダーのメニューで、いま見ているページの印として赤い下線を付ける
- 2026-12-07：メニューページのデザートは、品ごとに写真・品名・価格のカードで並べる（menu.json の各品に `photo` を書くと、そのカテゴリはカードになる）。写真は 2026-12-04 に渋谷店で撮ったもの（Drive「ホームページ写真／RECOCO渋谷／デザート」）。写真の「NYチーズ」はシナモンチーズケーキと同じ商品（川浦さん確認）。ページ上部の写真は、緑のソファ席のレココバームクーヘンに差し替えた（カードの写真と同じ場面にならないように）
- 2026-11-22：川浦の判断で、「日本初」は RECOCO（各席にレコードプレーヤー）・CASSE（カセットテープカフェ）・RETOPO（Y2Kカルチャーをテーマにした平成体験型カフェ）にだけ使う、に全サイトでそろえた（それまではサイトごとに決まりが違っていた）

## 関連するサイト

| サイト | 管理 |
| --- | --- |
| pom-inc.co.jp | GitHub `pom-inc-jp/pom-inc.co.jp`。このサイトの `/news.json` を取り込む |
| casse.cafe | GitHub `pom-inc-jp/casse.cafe`。姉妹店。撮影ページから案内している |
| site-tools | GitHub `pom-inc-jp/site-tools`。公開のワークフロー |

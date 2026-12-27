# 倉鼠快打

四隻倉鼠的一對一格鬥遊戲，單人對電腦，支援鍵盤與手機觸控。

```bash
npm install
npm run dev              # 電腦上玩
npm run dev -- --host    # 同一個 Wi-Fi 的手機也能連
npm test                 # 自動測試
npm run balance          # 電腦互打 720 場，印出各角色勝率
npm run build            # 輸出到 dist/
```

- 調整角色數值與招式：`src/fighters/`
- 對戰規則：`src/sim/`。只能透過 `step(state, p1, p2)` 推進，不可使用時間、`Math.random` 或 DOM，這是日後做線上對戰的前提
- 顯示判定框：網址加 `?debug`
- 畫面是 270 格高的低解析像素圖，再整數倍放大。倉鼠沒有圖檔，由 `src/pixel/` 依姿勢畫成：`clips.ts` 是動作表，`coats.ts` 是毛色與配件，`hamster.ts` 是畫法
- 招式與判定框總覽（開發伺服器）：`/dev/moves.html?box`
- 逐格看動作（開發伺服器）：`/dev/hamsters.html`

## SEO 與上線

- 正式網址：https://hamster-fight.dongstudio.live/ 。推到 `main` 就會自動測試、建置並更新到 GitHub Pages（`.github/workflows/deploy.yml`）。
- 正式網址寫在 `.env` 的 `SITE_URL`，標準網址、分享圖網址、`sitemap.xml` 和 `robots.txt` 都由它產生。
- 標題與描述在 `index.html`、`guide.html` 和 `vite.config.ts`；介紹頁的角色段落由 `src/fighters/` 的資料產生。
- 分享圖和圖示在 `public/`，要重做就開 `npm run dev` 後到 `/dev/share.html`。

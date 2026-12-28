# 鼠巴拉戲

四隻倉鼠的一對一格鬥遊戲，單人對電腦，支援鍵盤與手機觸控。有闖關模式（四關，每隻主角各有劇情）和自由對戰，破關後解鎖第五隻「芝麻」。

```bash
npm install
npm run dev              # 電腦上玩
npm run dev -- --host    # 同一個 Wi-Fi 的手機也能連
npm test                 # 自動測試
npm run balance          # 電腦互打，印出各角色、芝麻和各關強度的勝率
npm run build            # 輸出到 dist/
```

- 調整角色數值與招式：`src/fighters/`
- 闖關的台詞、對手順序、強度、魔王血量：`src/story/script.ts`；進度與解鎖：`src/story/progress.ts`（存在瀏覽器的 `hf-story`，刪掉就從頭開始）
- 場景：`src/render/stages/`，一個場景一個檔
- 對戰規則：`src/sim/`。只能透過 `step(state, p1, p2)` 推進，不可使用時間、`Math.random` 或 DOM，這是日後做線上對戰的前提
- 顯示判定框：網址加 `?debug`
- 畫面是 270 格高的低解析像素圖，再整數倍放大。倉鼠沒有圖檔，由 `src/pixel/` 依姿勢畫成：`clips.ts` 是動作表，`coats.ts` 是毛色與配件，`hamster.ts` 是畫法
- 攻擊特效：分級和畫法在 `src/render/effects.ts`，角色色、鬥氣和碎片在 `src/render/energy.ts`（形狀五隻共用，只有顏色不同）。全螢幕閃光一秒最多兩次，系統開「減少動態效果」時會關掉
- 聲音全部由程式合成，沒有音檔：音效在 `src/audio/sfx.ts`，對戰曲的曲譜在 `src/audio/music.ts`
- 招式與判定框總覽（開發伺服器）：`/dev/moves.html?box`
- 逐格看動作（開發伺服器）：`/dev/hamsters.html`；看場景：`/dev/stages.html`；看攻擊特效：`/dev/effects.html`；聽音效：`/dev/sounds.html`

## SEO 與上線

- 正式網址：https://hamster-fight.dongstudio.live/ 。推到 `main` 就會自動測試、建置並更新到 GitHub Pages（`.github/workflows/deploy.yml`）。
- 正式網址寫在 `.env` 的 `SITE_URL`，標準網址、分享圖網址、`sitemap.xml` 和 `robots.txt` 都由它產生。
- 標題與描述在 `index.html`、`guide.html` 和 `vite.config.ts`；介紹頁的角色段落由 `src/fighters/` 的資料產生。
- 分享圖和圖示在 `public/`，要重做就開 `npm run dev` 後到 `/dev/share.html`。

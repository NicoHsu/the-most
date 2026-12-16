# THE MOST 🎮 2026 最 OOXX 的詞

「我們先對齊一下」是你今年最常聽，還是最討厭的詞？開一面匿名詞語牆，邀請同事寫下理由、投下同感票，年末一起揭曉排行榜。

![像素辦公室與年度詞語牆，畫面為示範資料](docs/desktop.png)

[手機版預覽](docs/mobile.png) · [邀請同事](#邀請同事) · [管理與備份](#管理與備份)

## 快速部署

準備 Git 和具備 Compose v2.20.2 以上的 Docker 環境（Docker Engine 25 以上或近期的 Docker Desktop）。不用安裝 Node.js 或額外的資料庫。

```sh
git clone https://github.com/NicoHsu/the-most.git
cd the-most
docker compose up -d --build --wait
```

打開 **[http://localhost:3260](http://localhost:3260)**。首次啟動是空白活動，截圖中的範例和票數只出現在示範模式。開啟「我要匿名投稿」就能寫下第一個詞。

想先試玩？在同一個專案目錄執行以下指令，再打開 [http://localhost:3261](http://localhost:3261)。按 Ctrl+C 結束，試玩資料會隨容器移除。

```sh
docker compose run --rm --no-deps -e DB_PATH=:memory: -e BASE_PATH= -p 127.0.0.1:3261:3000 web node server.js --demo
```

## 邀請同事

預設只允許本機連線。若要在可信任的區域網路一起玩，在專案根目錄將 `.env.example` 複製為 `.env`，調整以下設定後重新執行 `docker compose up -d --wait`。

```dotenv
BIND_ADDRESS=0.0.0.0
WEB_PORT=3260
BASE_PATH=
```

用主機的區網 IP 開啟網站，例如 `http://192.168.1.20:3260/`，再按「分享活動」。請依實際主機位址替換範例 IP。若連接埠已被占用，修改 `WEB_PORT` 即可。

**網站免登入，能連線的人都可以查看、投稿及投票。** 綁定所有網路介面前請確認防火牆只允許活動參與者連線。公司活動建議使用內網、VPN 或有存取控制的 HTTPS 反向代理。避免投稿個資與機密。

### 使用自己的網域

同一台主機的反向代理可將 HTTPS 請求轉送至 `127.0.0.1:3260`。若網站使用根目錄，保持 `BASE_PATH` 空白。如果網址為 `https://example.org/the-most/`，設定 `BASE_PATH=/the-most`，代理轉送時保留路徑前綴。子路徑模式使用 Secure Cookie，需要 HTTPS。修改設定後重新執行 `docker compose up -d --wait`。

## 活動玩法

- 可選最討厭、最常聽、最療癒、最荒謬、最想說，或自訂「最＿＿」。自訂題目在統計頁歸入「自由發揮」。
- 每則投稿獨立計票。同一瀏覽器可按愛心投票，再按一次撤票。排行榜依同感票排序，詞語牆可切換熱門與最新。
- 年度統計顯示投稿數、總票數、最高票與類別分布。可見頁面每 15 秒同步資料。按在線人數旁的「Ⅱ」可暫停詞語牆、統計及在線人數的自動更新，按「▶」立即恢復。暫停時仍可投稿及投票。
- LIVE 每 10 秒更新，計算最近 45 秒回報的瀏覽器。共用 Cookie 的分頁合併計算。重啟服務後重新累計。

投稿不要求姓名或帳號，資料庫保存內容和時間。投票用隨機 Cookie 為每則投稿產生獨立雜湊。清除 Cookie 或更換瀏覽器可以重投，適合趣味活動。代理伺服器可能保留連線紀錄。

## 管理與備份

在專案目錄執行。先列出投稿，再將下方的 12 換成要處理的編號。下架會從詞語牆和統計中排除投稿，還原可保留票數。

```sh
docker compose exec web node manage.js list
docker compose exec web node manage.js hide 12
docker compose exec web node manage.js restore 12
```

SQLite 位於容器的 `/app/data/event.db`，由 Docker 命名卷保存。請維持相同的 Compose 專案名稱和目錄。正常更新會保留資料，**執行 `docker compose down -v` 會刪除活動資料**。

### 備份

先停機，再把整個資料目錄複製到專案外的新目錄。每次備份請使用不同名稱。

```sh
docker compose stop web
docker compose cp web:/app/data/. ../the-most-backup
docker compose start web
```

### 更新與排查

```sh
git pull --ff-only
docker compose up -d --build --wait
docker compose ps
docker compose logs --tail 80 web
```

## 本機開發

使用 Node.js 22.13 以上，建議 Node.js 24。後端使用內建 HTTP 和 SQLite，前端使用原生 JavaScript、CSS 和 Canvas。啟動服務無需安裝 npm 套件。執行無障礙測試前請先跑 `npm ci` 和 `npx playwright install chromium`。

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 本機示範，含九則範例，資料存於 `data/demo.db` |
| `npm start` | 空白活動起步，資料存於 `data/event.db` |
| `npm test` | 用臨時資料庫測試投稿、投票、在線計數、下架與還原 |
| `npm run test:a11y` | 使用 Chromium 與 axe-core 檢查鍵盤焦點、無障礙狀態、自動更新與版面 |

直接執行 Node.js 預設使用 [http://127.0.0.1:3000](http://127.0.0.1:3000)。可透過環境變數 `HOST`、`PORT`、`DB_PATH`、`BASE_PATH` 調整。內建在線計數適合單一服務實例。

### 字型授權

專案內附 [Fusion Pixel](LICENSE-Fusion) 與 [Press Start 2P](LICENSE-PressStart)，皆依 SIL Open Font License 1.1 授權。散布字型時請保留相應授權檔。

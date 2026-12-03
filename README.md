# kyle. / things — V1.0

內容優先的個人網站，藍色主題、淺色/暗色模式、五個分類分區、即時搜尋、隨機探索、獨立內容頁。原有 GitHub 專案與遊戲不重寫。

## 最簡單的使用方式（現有 GitHub repository）
1. 先保留原本 repository 的備份（例如下載 Code > Download ZIP，或建立 backup branch）。
2. 把本 ZIP 解壓到現有 repository 的根目錄，保留既有的 8 個根目錄檔案。請確認 `.github` 也有上傳。
3. 在該目錄執行 `python migrate_legacy.py`，它將原始檔案依照 Git blob SHA 驗證後複製至 `legacy/original/`；不會刪除原檔。如果沒有原始 checkout，執行 `python migrate_legacy.py --online` 從固定 commit 抓取。請將 `legacy/original` 一併 commit。
4. 可執行 `python build.py` 生成 `dist/`，以 `python -m http.server 8000 --directory dist` 本機預覽（http://localhost:8000）。
5. 確認 `legacy/original/` 八個檔案完整後，才可執行 `python migrate_legacy.py --clean-root` 清理根目錄，程式僅刪除與已備份原始檔相符的重複檔，任何修改過的檔案都會保留。新版首頁及舊網址相容頁由 build.py 生成，不需要手動複製 dist。
6. GitHub Settings > Pages > Build and deployment > Source 選 **GitHub Actions**。將新版 source 推送至 main，執行 `.github/workflows/pages.yml`；也可從 Actions 手動執行。正式頁面從 dist 發布。請勿在第 3 步前清理根目錄。

**本套件沒有直接更改你的 repository。** `preview.html` 是單檔預覽，舊遊戲按鈕連到原本線上網站；正式建置時連到自己的歸檔版本。舊檔案的原始位元組需透過第 3 步帶入，套件本身未含舊檔案。原始版本固定為 `044e6e7e8019e5002bfd45ccc8245c1411dda68d`。

## 新增內容
在 `content/` 下依分類建立任意層數的資料夾，每個作品有一份 `entry.json`，以現有範例為基準。

- `type`: projects / tools / library / playground / stories，必須與第一層資料夾相同。
- `title`, `en`, `description`, `tags`, `status`, `visual`, `order`, `sections`: 作品資料、封面樣式、排序、詳情文字。
- `file`: 同一作品資料夾中的單一下載附件（例如 ZIP/PDF/PPTX）。
- `read`: 同一作品資料夾中的單一 HTML 或 PDF，供直接開啟。單檔 HTML 請內嵌相依資源。
- `draft: true`: 只出現在 `--preview-only` 預覽，不會發佈到正式網站。
- `legacy`: 對應既有的原版互動作品檔案，不要用於新作品。

只有 `file` 與 `read` 明確指定的附件會被複製到部署結果。勿將私有檔放進公開 Git repository，即使沒有被建置。

每次 build 自動掃描 entry.json、建立獨立網址、分類區塊與搜尋索引，知識庫分類按資料夾路徑生成。暫時以統一介紹頁及附件連結支援簡報與小說，並沒有完整的投影片控制器或章節閱讀器。

## 舊作品整理
`legacy/original/` 保存原本八個檔案，保留相對路徑依賴。舊網址 `2048.html`、`NeonShooter.html`、`PBEG.html`、`envelopelottery.html`、`project1.html` 由 build 生成相容轉址；舊首頁可從 About 頁進入。新版各遊戲有各自介紹頁，遊戲原始碼不修改。

## 公開內容注意事項
酸櫻桃簡報、受試者補充監控系統、修仙小說入口仍為待發布，沒有虛構簡報、下載檔或章節。上傳前自行檢查著作權、研究資料及授權。

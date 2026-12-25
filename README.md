# Anzeigetafel

德鐵風格的出發看板，顯示德國約 5,400 個車站的即時班次。適用手機、平板與桌面瀏覽器，不需伺服器。

**網站：** https://wante98.github.io/Anzeigetafel/

- 按右上角「設定」換車站，可輸入德文或主要城市的中文名。`?station=8000261` 可直接指定車站。
- 點一下班次可看所有停靠站。
- 介面有德文、繁體中文、英文。

## 本機執行

純靜態網頁，用任何靜態伺服器開啟即可，例如 `python3 -m http.server`。測試：`npm test`。

## 資料

瀏覽器直接讀取德鐵站內看板使用的公開端點（`iris.noncd.db.de`）。它沒有正式文件或服務保證，可能隨時改變。
連線失敗時，會先顯示最多 15 分鐘前的資料，之後改用示範資料，並以黃色橫幅標明。

車站資料：Deutsche Bahn，CC BY 4.0（經 `db-stations` 整理）。字型：Fira Sans，SIL OFL。

非官方專案，與 Deutsche Bahn 無關。班次請以車站現場資訊為準。

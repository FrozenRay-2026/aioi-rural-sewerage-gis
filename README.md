# あいおい農業集落排水マップ｜相生市農業集落排水 公開型GIS

相生市農業集落排水図の公開データを地図で見るための、個人運営・非公式の公開型Web GISです。相生市とは無関係で、公式の施設情報ではありません。

公開URL（予定）: https://frozenray-2026.github.io/aioi-rural-sewerage-gis/

## 概要

- Leaflet + CanvasレンダラーによるWeb地図
- 背景地図: OpenStreetMap（初期）、地理院淡色地図、地理院全国最新写真、兵庫県50cmメッシュCS立体図
- レイヤ構成・順序・図式（色 `#a0001e` 系、管渠の線種、人孔の記号、ます、取付管、処理場、引出線、注記）は、公開されているQGISプロジェクト「Rural Sewerage.qgz」の図式をWebで再現したものです
- 表示縮尺に応じて遅延読み込みします（管渠・処理場はzoom14以上、人孔・ます・取付管はzoom16以上、引出線・注記はzoom17以上）
- 地物をクリックすると、画面内の属性パネルに全属性を表示します

## 出典・ライセンス

- 出典: 相生市農業集落排水図（姫路市・播磨圏域連携中枢都市圏オープンデータカタログ）
  - 元データ: https://city.himeji.gkan.jp/gkan/dataset/aioiruralsewerage
  - QGISプロジェクト（Rural Sewerage.qgz）: https://www.geospatial.jp/ckan/dataset/b0b601cf-70cb-4dcd-be5f-7d1742dd8fc3/resource/5ab667ff-4e13-413d-8774-d292f312d4b0/download/rural-sewerage.qgz
- データのライセンス: 公共データ利用規約第1.0版（PDL1.0）
- コードのライセンス: GPL-3.0（[LICENSE](LICENSE) 参照）。データのライセンスとは別です

## データの扱い

データは複製・保存していません。このサイトは、公開先（geospatial.jp 上のCKANリソース）のGeoJSONをブラウザから直接参照して表示します。そのため、表示内容は公開先の最新データに従い、公開先が停止すると表示できません。

## ローカル確認方法

静的ファイルのみで動作します。リポジトリ直下でHTTPサーバを起動して開いてください（`file://` では背景タイル等が制限される場合があります）。

```sh
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く
```

## ファイル構成

- `index.html` — ページ本体
- `app.js` — 地図・レイヤ・図式・属性表示
- `style.css` — スタイル
- `README.md` — このファイル
- `LICENSE` — コードのライセンス（GPL-3.0）

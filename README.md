# 【非公式】あいおい農業集落排水マップ｜相生市農業集落排水 公開型GIS

相生市農業集落排水図の公開データを地図で見るための、個人運営・非公式の公開型Web GISです。相生市とは無関係で、公式の施設情報ではありません。

公開URL（予定）: https://frozenray-2026.github.io/aioi-rural-sewerage-gis/

## 概要

- Leaflet + CanvasレンダラーによるWeb地図
- 背景地図: OpenStreetMap（初期）、地理院淡色地図、地理院全国最新写真、兵庫県50㎝メッシュCS立体図。独立チェックで重ね合わせ可能（乗算表示）、地図はzoom22まで拡大可能（タイルはmaxNativeZoomで頭打ち）
- レイヤ構成・描画順・図式は、公開されているQGISプロジェクト「Rural Sewerage.qgz」の図式をWebで再現したものです。排除区分・使用状態による条件色、ルール未該当の非表示、人孔中文字のラベル規則、回転（-sys_angle）、注記配置（quadOffset）と衝突回避（zoom18以下。zoom19以上は注記・引出線・人孔中文字を被っていても全表示）、管渠・取付管は端部トリムせず人孔まで繋ぎ、流れ方向の矢印マーカーは全ズームで常時表示（先端が人孔に接する）、凡例は地図と同じ記号・線・矢印の生成関数で描画、地図単位サイズのzoom換算（最小/最大pxでクランプ）を含みます。丸型人孔は真円、小判型のみ楕円（幅1m×高0.8m）です
- 表示縮尺に応じて遅延読み込みします（QGISのminScale換算：管渠zoom14以上、処理場zoom16以上、人孔・ます・取付管zoom17以上、引出線・注記zoom18以上）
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

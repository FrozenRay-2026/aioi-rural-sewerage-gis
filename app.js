'use strict';
/* 【非公式】あいおい農業集落排水マップ
   データは複製・保存せず、公開先GeoJSONを直接参照する。
   レイヤ構成・図式は QGISプロジェクト Rural Sewerage.qgz（project.qgs）を再現する。
   - 条件色（排除区分・使用状態のデータ定義プロパティ）、ルール未該当は非表示
   - 人孔中文字はラベル7ルール、回転は -sys_angle、quadOffset配置
   - 注記・引出線はzoom19以上でのみ表示し、被っていても全表示（zoom18以下は非表示）。人孔中文字は記号の一部として従来通り表示し、衝突回避はzoom18以下、zoom19以上は全表示
   - 管渠・取付管は端部トリムせず人孔まで繋ぎ、流れ方向の矢印は常時表示。
     矢印の先端は人孔中心ではなく人孔記号の端（縁）に接する位置に置く（人孔表示zoom17以上）
   - サイズ・線幅・文字は地図単位（m）をzoom換算し、最小/最大pxでクランプ
   - 凡例は地図と同じ記号・線・矢印の生成関数で描く */
const BASE_COLOR = '#a0001e';        // rgb(160,0,30) 基本色
const BRANCH_BASE = '#b7484b';       // rgb(183,72,75) 枝線の基本色（条件色が無い場合）
const EXCLUSION_COLORS = {           // 排除区分
  '分流式汚水': 'rgb(190,0,0)',
  '分流式雨水': 'rgb(50,50,200)',
  '合流式': 'rgb(160,160,0)'
};
const STATUS_COLORS = {              // 使用状態（供用施設以外）
  '残置物件': 'rgb(0,130,0)',
  '撤去施設': 'rgb(190,190,190)',
  '排水設備': 'rgb(0,160,160)',
  '計画施設': 'rgb(255,190,0)'
};
const BASE = 'https://www.geospatial.jp/ckan/dataset/b0b601cf-70cb-4dcd-be5f-7d1742dd8fc3/resource/';
const url = (id, file) => BASE + id + '/download/' + file;

/* 表示縮尺: QGIS minScale を緯度34.83°・96dpiでzoom換算
   管渠25000≒14.2→14 / 処理場10000≒15.5→16 / 人孔・ます・取付管2500≒17.5→17
   引出線・注記1000≒18.8→19（zoom18以下は注記・引出線とも非表示。zoom19以上は被っていても全表示）
   地図自体はzoom22まで拡大可能（背景タイルはmaxNativeZoomで頭打ち、拡大表示）。 */
const LAYERS = {
  manhole:       { name: '人孔', type: 'manhole', minZoom: 17, pane: 700,
    url: url('9c74d0c3-8b0d-458f-a011-9e31349ebd32', 'manhole.geojson') },
  manholeLeader: { name: '人孔_引出線', type: 'leader', minZoom: 19, pane: 690,
    url: url('4a9f4188-f7ef-421f-b703-cc7c1103fbc5', 'manholeleader.geojson') },
  pumpName:      { name: '人孔_ポンプ名称', type: 'label', minZoom: 19, pane: 680, quad: 4, fontM: 0.8, color: BASE_COLOR, rotate: false,
    url: url('0824df62-bd2e-43d7-af00-29488910a958', 'pumpname.geojson') },
  manholeGround: { name: '人孔_地盤高(注意)', type: 'label', minZoom: 19, pane: 670, quad: 1, fontM: 1, color: 'rgb(50,50,50)', rotate: true,
    url: url('5e8342ca-180b-4fd8-8584-e2dea7857627', 'manholegroundlevel.geojson') },
  pipe:          { name: '管渠', type: 'pipe', minZoom: 14, pane: 660,
    url: url('5fc0d2f5-6e8b-47de-9cea-bacc7f746715', 'pipe.geojson') },
  pipeLeader:    { name: '管渠_引出線', type: 'leader', minZoom: 19, pane: 650,
    url: url('fe3b257c-1414-4cf3-ac94-90ccb4cac540', 'pipeleader.geojson') },
  pipeDiameter:  { name: '管渠_管径', type: 'label', minZoom: 19, pane: 640, quad: 1, fontM: 1, color: 'rgb(50,50,50)', rotate: true,
    url: url('81ef9233-94cd-4c07-b435-32b6fabd066a', 'pipediameter.geojson') },
  pipeUpper:     { name: '管渠_上管高(注意)', type: 'label', minZoom: 19, pane: 630, quad: 7, fontM: 1, color: 'rgb(50,50,50)', rotate: true,
    url: url('f747923f-094d-4826-bbba-45a4e9c6d51e', 'pipeupperinvert.geojson') },
  pipeLower:     { name: '管渠_下管高(注意)', type: 'label', minZoom: 19, pane: 620, quad: 7, fontM: 1, color: 'rgb(50,50,50)', rotate: true,
    url: url('729d9777-20bf-41cf-ba5e-c5321620644b', 'pipelowerinvert.geojson') },
  basin:         { name: 'ます', type: 'basin', minZoom: 17, pane: 610,
    url: url('b889b69f-38d3-49f0-a9ee-fbea12556a7b', 'basin.geojson') },
  lateral:       { name: '取付管', type: 'lateral', minZoom: 17, pane: 600,
    url: url('4f9f9782-98af-4ea3-a8f8-7870ad0a00a7', 'lateral.geojson') },
  lateralAttr:   { name: '取付管注記属性', type: 'label', minZoom: 19, pane: 590, quad: 5, fontM: 1, color: 'rgb(50,50,50)', rotate: true,
    url: url('c6f20918-223f-4aab-b140-7c6c1f70f8e6', 'lateralattribute.geojson') },
  treat:         { name: '処理場', type: 'treat', minZoom: 16, pane: 580,
    url: url('50d8b52d-b44a-4d85-8eed-622fc17d4aa2', 'treatplant.geojson') }
};
/* QGISレイヤツリー通り。描画順（pane）は上記LAYERSのpane値で再現。 */
const TREE = [
  { name: '下水道台帳', expanded: true, children: [
    { name: '農業集落排水', expanded: true, children: [
      { name: '人孔', expanded: false, layers: ['manhole', 'manholeLeader', 'pumpName', 'manholeGround'] },
      { name: '管渠', expanded: false, layers: ['pipe', 'pipeLeader', 'pipeDiameter', 'pipeUpper', 'pipeLower'] },
      { layers: ['basin'] },
      { name: '取付管', expanded: false, layers: ['lateral', 'lateralAttr'] },
      { layers: ['treat'] }
    ]}
  ]},
  { name: 'その他の背景地図', expanded: true, basemaps: true }
];
/* 背景: QGIS順（上から CS / OSM / 淡色 / 写真）、blendMode=6（乗算）、独立チェック */
const BASEMAPS = [
  { id: 'cs', name: '兵庫県50㎝メッシュCS立体図', url: 'https://rinya-hyogo.geospatial.jp/2023/rinya/tile/csmap/{z}/{x}/{y}.png',
    attribution: '兵庫県50cmメッシュCS立体図', minZoom: 8, maxNativeZoom: 18, pane: 240, checked: false },
  { id: 'osm', name: 'OpenStreetMap', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', minZoom: 0, maxNativeZoom: 19, pane: 230, checked: true },
  { id: 'pale', name: '地理院淡色地図', url: 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>', minZoom: 5, maxNativeZoom: 18, pane: 220, checked: false },
  { id: 'photo', name: '地理院全国最新写真', url: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>', minZoom: 2, maxNativeZoom: 18, pane: 210, checked: false }
];

const map = L.map('map', { renderer: L.canvas({ padding: 0.5 }), zoomControl: true, maxZoom: 22 });
/* 初期表示: 地物bbox（lon134.414-134.479, lat34.764-34.894）は市域全体とほぼ同じで管渠が見えないため、
   地物が最も密な区域（若狭野町付近 lon134.44, lat34.828）に寄せ、管渠・人孔が見えるzoom17で開く */
map.setView([34.828, 134.442], 17);
L.control.scale({ imperial: false }).addTo(map);

/* 地図単位(m)→px換算（緯度34.83°） */
function pxPerMeter() {
  return Math.pow(2, map.getZoom()) / (156543.03392 * Math.cos(34.83 * Math.PI / 180));
}
function mPx(meters, min, max, scale) {
  const v = meters * (scale === undefined ? pxPerMeter() : scale);
  return Math.max(min, Math.min(max, v));
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- 背景地図（重ね合わせ・乗算） ---------- */
const basemapLayers = new Map();
for (const def of BASEMAPS) {
  const pane = map.createPane('base-' + def.id);
  pane.style.zIndex = def.pane;
  pane.style.mixBlendMode = 'multiply';
  const layer = L.tileLayer(def.url, {
    attribution: def.attribution, minZoom: def.minZoom,
    maxNativeZoom: def.maxNativeZoom, maxZoom: 22, pane: 'base-' + def.id
  });
  basemapLayers.set(def.id, layer);
  if (def.checked) layer.addTo(map);
}

/* ---------- 属性パネル ---------- */
const attrPanel = document.getElementById('attrPanel');
const attrTitle = document.getElementById('attrTitle');
const attrBody = document.getElementById('attrBody');
document.getElementById('attrClose').addEventListener('click', () => { attrPanel.hidden = true; });
function showAttributes(layerName, props) {
  attrTitle.textContent = layerName + ' の属性';
  const rows = Object.entries(props || {})
    .map(([k, v]) => '<tr><th>' + esc(k) + '</th><td>' + esc(v === null || v === undefined ? '' : v) + '</td></tr>')
    .join('');
  attrBody.innerHTML = '<table>' + (rows || '<tr><td>属性がありません</td></tr>') + '</table>';
  attrPanel.hidden = false;
}

/* ---------- 条件色 ---------- */
function exclusionColor(p, fallback) {
  return EXCLUSION_COLORS[p['排除区分']] || fallback;
}
function statusColor(p, fallback) {
  return STATUS_COLORS[p['使用状態']] || fallback;
}
/* 人孔（縁・中文字）: 供用施設は排除区分色、それ以外は使用状態色 */
function manholeColor(p) {
  if (p['使用状態'] === '供用施設') return exclusionColor(p, BASE_COLOR);
  return statusColor(p, BASE_COLOR);
}

/* ---------- 管渠ルール（未該当は非表示） ---------- */
function pipeRule(p) {
  const excl = p['排除区分'];
  if (p['管機能'] === '圧送管') {
    if (!EXCLUSION_COLORS[excl]) return null;
    return { color: BASE_COLOR, widthM: 0.2, dashM: [1, 1], arrowColor: EXCLUSION_COLORS[excl], arrowM: 0.025 };
  }
  if (STATUS_COLORS[p['使用状態']]) {
    const c = STATUS_COLORS[p['使用状態']];
    return { color: c, widthM: 0.2, dashM: 'dot', arrowColor: c, arrowM: 0.02 };
  }
  if (p['使用状態'] !== '供用施設') return null;
  const branch = p['幹枝区分'];
  if (branch === '枝線') return { color: exclusionColor(p, BRANCH_BASE), widthM: 0.2, dashM: null, arrowColor: exclusionColor(p, BASE_COLOR), arrowM: 0.02 };
  if (branch === '幹線') return { color: exclusionColor(p, BASE_COLOR), widthM: 0.2, dashM: null, arrowColor: exclusionColor(p, BASE_COLOR), arrowM: 0.02 };
  if (branch === '流域幹線') return { color: exclusionColor(p, BASE_COLOR), widthM: 0.2, dashM: [0.1, 0.5], arrowColor: exclusionColor(p, BASE_COLOR), arrowM: 0.02 };
  if (branch === '不明' || branch === null || branch === undefined || branch === '') {
    return { color: exclusionColor(p, BASE_COLOR), widthM: 0.15, dashM: [0.00525, 0.3], arrowColor: exclusionColor(p, BASE_COLOR), arrowM: 0.02 };
  }
  return null;
}
function lateralRule(p) {
  if (p['使用状態'] === '供用施設') return { color: exclusionColor(p, BASE_COLOR), dashM: null };
  if (STATUS_COLORS[p['使用状態']]) return { color: STATUS_COLORS[p['使用状態']], dashM: [0.00525, 0.3] };
  return null;
}
function dashPx(dashM, scale) {
  if (!dashM) return null;
  if (dashM === 'dot') return mPx(0.05, 1, 100, scale) + ' ' + mPx(0.25, 3, 200, scale);
  const s = scale === undefined ? pxPerMeter() : scale;
  return dashM.map(m => Math.max(0.5, m * s)).join(' ');
}
function lineStyle(rule, scale) {
  return {
    color: rule.color, opacity: 1, lineCap: 'square', lineJoin: 'bevel',
    weight: mPx(rule.widthM || 0.15, 1.2, 40, scale), dashArray: dashPx(rule.dashM, scale)
  };
}
function leaderStyle() {
  return { color: '#000', weight: 0.4, opacity: 1, lineCap: 'square', lineJoin: 'bevel' }; // 0.1mm≒0.38px
}

/* 管渠・取付管は端部トリムしない（人孔と離れて見えるため、終点までそのまま繋ぐ） */
function lineParts(geom) {
  if (!geom) return [];
  if (geom.type === 'LineString') return [geom.coordinates];
  if (geom.type === 'MultiLineString') return geom.coordinates;
  return [];
}

/* ---------- 人孔の形・中文字 ---------- */
function manholeShape(p) {
  const t = String(p['人孔型式'] || '');
  const left = n => t.slice(0, n);
  if (['Y', '０', '１', '２', '３', '４', '５', '６', '７'].includes(left(1)) ||
      left(2) === '小口' || left(1) === '桝' || left(3) === 'その他' ||
      left(2) === '不明' || left(8) === '特殊人孔（円形）') return 'circle';
  if (left(3) === 'ダミー') return 'dummy';
  if (['特１', '特２', '特３', '特４'].includes(left(2)) || left(8) === '特殊人孔（角形）') return 'square';
  if (left(1) === '短') return 'pentagon';
  if (left(2) === '小判') return 'ellipse';
  if (left(3) === '吐け口') return 'halfTriangles';
  if (left(4) === 'キャップ') return 'line';
  if (left(2) === '属性') return 'decagon';
  return null; // 未該当は非表示
}
function manholeLetter(p) {
  const t = String(p['人孔型式'] || '');
  const pump = p['人孔機能'] === 'ポンプ';
  if (pump) {
    return ['０号人孔', '１号人孔', '２号人孔', '３号人孔', '４号人孔',
            '特殊人孔（角形）', '特殊人孔（円形）', '不明'].includes(t) ? 'P' : '';
  }
  if (['Y号人孔', '０号人孔', '１号人孔', '２号人孔', '３号人孔', '４号人孔',
       '５号人孔', '６号人孔', '７号人孔'].includes(t)) return t.charAt(0);
  if (['特１人孔', '特２人孔', '特３人孔', '特４人孔'].includes(t)) return t.charAt(1);
  if (t === '不明') return 'XX';
  if (t === 'その他') return 'OT';
  if (t === '桝人孔') return 'V2';
  if (/.*小口.*/.test(t)) return 'V3';
  return '';
}
function polygonPoints(n, cx, cy, r, rotDeg) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (rotDeg + i * 360 / n) * Math.PI / 180;
    pts.push((cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2));
  }
  return pts.join(' ');
}
/* SVG記号。sizeM=直径(m)、outlineM=縁幅(m)。
   地図と凡例で共用する。凡例は scale（px/m）を固定して同じ形・色・縁で描く。
   proportionalOutline=true のとき、サイズ上限で縮めた分だけ縁幅も比例させる（凡例の処理場用）。 */
function symbolSvg(shape, color, sizeM, outlineM, fill, options) {
  const opts = options || {};
  const scale = opts.scale === undefined ? pxPerMeter() : opts.scale;
  const size = mPx(sizeM, opts.minSize === undefined ? 12 : opts.minSize,
                   opts.maxSize === undefined ? 90 : opts.maxSize, scale);
  const ow = Math.max(1, outlineM * (opts.proportionalOutline ? size / sizeM : scale));
  const pad = ow / 2 + 1;
  const w = size + pad * 2, cx = w / 2, cy = w / 2, r = size / 2;
  const common = 'fill="' + fill + '" stroke="' + color + '" stroke-width="' + ow + '" stroke-linejoin="bevel"';
  let body = '';
  if (shape === 'circle' || shape === 'dummy') {
    body = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' + common + '/>';
  } else if (shape === 'square') {
    body = '<rect x="' + (cx - r) + '" y="' + (cy - r) + '" width="' + size + '" height="' + size + '" ' + common + '/>';
  } else if (shape === 'pentagon') {
    body = '<polygon points="' + polygonPoints(5, cx, cy, r, -90) + '" ' + common + '/>';
  } else if (shape === 'decagon') {
    body = '<polygon points="' + polygonPoints(10, cx, cy, r, -90) + '" ' + common + '/>';
  } else if (shape === 'ellipse') {
    body = '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + r + '" ry="' + (r * 0.8) + '" ' + common + '/>';
  } else if (shape === 'halfTriangles') {
    body = '<polygon points="' + cx + ',' + (cy - r) + ' ' + (cx + r) + ',' + (cy + r) + ' ' + cx + ',' + (cy + r) + '" ' + common + '/>' +
           '<polygon points="' + cx + ',' + (cy - r) + ' ' + (cx - r) + ',' + (cy + r) + ' ' + cx + ',' + (cy + r) + '" ' + common + '/>';
  } else if (shape === 'line') {
    body = '<line x1="' + (cx - r) + '" y1="' + cy + '" x2="' + (cx + r) + '" y2="' + cy +
           '" stroke="' + color + '" stroke-width="' + ow + '" stroke-linecap="square"/>';
  } else if (shape === 'crossSquare') {
    body = '<rect x="' + (cx - r) + '" y="' + (cy - r) + '" width="' + size + '" height="' + size + '" fill="none" stroke="' + color + '" stroke-width="' + ow + '"/>' +
           '<path d="M' + (cx - r) + ',' + (cy - r) + ' L' + (cx + r) + ',' + (cy + r) +
           ' M' + (cx + r) + ',' + (cy - r) + ' L' + (cx - r) + ',' + (cy + r) +
           '" stroke="' + color + '" stroke-width="' + ow + '" stroke-linecap="square"/>';
  }
  return { svg: '<svg width="' + w + '" height="' + w + '" viewBox="0 0 ' + w + ' ' + w + '">' + body + '</svg>', w };
}
function rotationOf(p) {
  const a = Number(p.sys_angle);
  return Number.isFinite(a) ? -a : 0;
}
/* ---------- 記号HTML（地図と凡例で共用。凡例専用の近似描画は作らない） ---------- */
function manholeSymbolHtml(p, scale) {
  const shape = manholeShape(p);
  if (!shape) return null;
  const color = manholeColor(p);
  const sizeM = shape === 'dummy' ? 0.8 : shape === 'decagon' ? 0.5 : shape === 'line' ? 0.7 : 1;
  const fill = shape === 'dummy' ? BASE_COLOR : '#fff';
  const { svg, w } = symbolSvg(shape, color, sizeM, 0.0825, fill, { scale });
  const letter = manholeLetter(p);
  const fontPx = mPx(0.825, 8, 60, scale);
  const angle = shape === 'dummy' ? 0 : rotationOf(p);
  const html = '<div class="sym-wrap" style="width:' + w + 'px;height:' + w + 'px;transform:rotate(' + angle + 'deg)">' + svg +
    (letter ? '<span class="mh-letter" style="color:' + color + ';font-size:' + fontPx + 'px">' + esc(letter) + '</span>' : '') + '</div>';
  return { html, w, shape, color, letter, fontPx, angle };
}
function basinSymbolHtml(p, scale) {
  if (p['使用状態'] !== '供用施設') return null;
  const cls = p['ます分類'];
  const color = exclusionColor(p, BASE_COLOR);
  let shape, sizeM, fill;
  if (cls === '公共汚水桝') { shape = 'circle'; sizeM = 0.7; fill = color; }
  else if (cls === 'キャップ止') { shape = 'line'; sizeM = 0.5; fill = 'none'; }
  else if (cls === '不明') { shape = 'crossSquare'; sizeM = 0.7; fill = 'none'; }
  else return null;
  const outlineM = cls === '公共汚水桝' ? 0.2 : 0.1;
  const { svg, w } = symbolSvg(shape, color, sizeM, outlineM, fill, { scale });
  const angle = cls === '公共汚水桝' ? 0 : rotationOf(p);
  const html = '<div class="sym-wrap" style="width:' + w + 'px;height:' + w + 'px;transform:rotate(' + angle + 'deg)">' + svg + '</div>';
  return { html, w, shape, color, angle };
}
function treatSymbolHtml(scale, maxSize) {
  const { svg, w } = symbolSvg('circle', BASE_COLOR, 5, 0.5, '#fff',
    { scale, maxSize, proportionalOutline: maxSize !== undefined });
  const fontPx = Math.min(mPx(4, 12, 90, scale), w * 0.8);
  const html = '<div class="sym-wrap" style="width:' + w + 'px;height:' + w + 'px">' + svg +
    '<span class="mh-letter" style="color:' + BASE_COLOR + ';font-size:' + fontPx + 'px">T</span></div>';
  return { html, w, fontPx };
}
/* 流れ方向の三角マーカー。地図（Canvasポリゴン）と凡例（SVG）で同じ形の割合を使う。
   先端が人孔記号の端（縁）に接し、底辺が上流側に来る。 */
function arrowPolygonPoints(size) {
  // viewBox 0 0 10 10 換算: 先端(10,5)、底辺(2,1)-(2,9)
  return [[size, size / 2], [size * 0.2, size * 0.1], [size * 0.2, size * 0.9]];
}
/* 矢印サイズ(px)。基本は地図単位換算（三角size＋縁≒0.845m／圧送管0.85m）。
   ただし人孔記号は最小12pxにクランプされるため、矢印だけ地図単位換算のままだと
   zoom19-20で矢印が人孔に対して小さくなりすぎる。そこで人孔の表示径
   （1m記号の表示px）に対する比率（0.845／1）を下限とし、表示上の比率を全ズームで保つ。
   zoom21以上は人孔・矢印ともクランプに当たらず実寸（地図単位換算そのまま）になる。 */
function manholeDiameterPx(scale) {
  return mPx(1, 12, 90, scale);
}
/* 矢印先端を管渠終点（人孔中心）から上流へ戻す距離(px)。
   人孔記号が表示されるzoom17以上では、人孔の表示半径分戻して先端を記号の端（縁）に接させる。
   zoom14-16は人孔記号が非表示（minZoom17）のため、戻すと線の終点との間に隙間だけが見える。
   そのため人孔非表示ズームでは戻さず、先端を管渠終点に置く。 */
function arrowTipOffsetPx(zoom, scale) {
  return zoom >= LAYERS.manhole.minZoom ? manholeDiameterPx(scale) / 2 : 0;
}
function arrowSizePx(rule, scale) {
  const sizeM = 0.825 + rule.arrowM;
  return Math.max(mPx(sizeM, 8, 60, scale), manholeDiameterPx(scale) * sizeM);
}
function arrowSvg(color, size) {
  const pts = arrowPolygonPoints(size).map(pt => pt[0] + ',' + pt[1]).join(' ');
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
    '<polygon points="' + pts + '" fill="' + color + '" stroke="' + color + '" stroke-linejoin="miter"/></svg>';
}

/* ---------- ラベル候補（衝突回避用） ---------- */
let labelCandidates = [];
function textWidthPx(text, fontPx) {
  let w = 0;
  for (const ch of text) w += (ch.charCodeAt(0) > 0xff ? 1 : 0.55) * fontPx;
  return w;
}
function labelBox(c) {
  const pt = map.latLngToContainerPoint(c.latlng);
  const w = textWidthPx(c.text, c.fontPx), h = c.fontPx * 1.2;
  let x0, y0;
  if (c.quad === 1) { x0 = pt.x - w / 2; y0 = pt.y - h; }        // 上
  else if (c.quad === 7) { x0 = pt.x - w / 2; y0 = pt.y; }       // 下
  else if (c.quad === 5) { x0 = pt.x; y0 = pt.y - h / 2; }       // 右
  else { x0 = pt.x - w / 2; y0 = pt.y - h / 2; }                  // 4: 中心
  if (c.angle) { // 回転した外接矩形で近似
    const rad = Math.abs(c.angle) * Math.PI / 180;
    const rw = w * Math.cos(rad) + h * Math.sin(rad);
    const rh = w * Math.sin(rad) + h * Math.cos(rad);
    const cx = x0 + w / 2, cy = y0 + h / 2;
    return { x0: cx - rw / 2, y0: cy - rh / 2, x1: cx + rw / 2, y1: cy + rh / 2 };
  }
  return { x0, y0, x1: x0 + w, y1: y0 + h };
}
function resolveLabelCollisions() {
  /* zoom19以上は注記・人孔中文字を被っていても全表示する（間引かない） */
  if (map.getZoom() >= 19) {
    for (const c of labelCandidates) if (c.el) c.el.style.visibility = '';
    return;
  }
  const sorted = [...labelCandidates].sort((a, b) => a.order - b.order);
  const placed = [];
  for (const c of sorted) {
    if (!c.el) continue;
    const box = labelBox(c);
    const hit = placed.some(b => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0);
    c.el.style.visibility = hit ? 'hidden' : '';
    if (!hit) placed.push(box);
  }
}

/* ---------- 点・注記アイコン ---------- */
function quadTransform(quad, angle) {
  const t = quad === 1 ? 'translate(-50%,-100%)'
    : quad === 7 ? 'translate(-50%,0)'
    : quad === 5 ? 'translate(0,-50%)'
    : 'translate(-50%,-50%)';
  return 'rotate(' + angle + 'deg) ' + t;
}
function pointMarker(def, feature) {
  const p = feature.properties || {};
  const c = feature.geometry.coordinates;
  const latlng = [c[1], c[0]];
  if (def.type === 'manhole') {
    const sym = manholeSymbolHtml(p);
    if (!sym) return null;
    const { html, w, letter, fontPx, angle } = sym;
    const marker = L.marker(latlng, {
      icon: L.divIcon({ className: 'sym-icon', html, iconSize: [w, w], iconAnchor: [w / 2, w / 2] }),
      pane: 'pane-' + def.pane, keyboard: false
    });
    if (letter) {
      marker._labelCandidate = { latlng, text: letter, fontPx, quad: 4, angle, order: 0, el: null, selector: '.mh-letter' };
    }
    return marker;
  }
  if (def.type === 'basin') {
    const sym = basinSymbolHtml(p);
    if (!sym) return null;
    const { html, w } = sym;
    return L.marker(latlng, {
      icon: L.divIcon({ className: 'sym-icon', html, iconSize: [w, w], iconAnchor: [w / 2, w / 2] }),
      pane: 'pane-' + def.pane, keyboard: false
    });
  }
  if (def.type === 'treat') {
    const { html, w, fontPx } = treatSymbolHtml();
    const marker = L.marker(latlng, {
      icon: L.divIcon({ className: 'sym-icon', html, iconSize: [w, w], iconAnchor: [w / 2, w / 2] }),
      pane: 'pane-' + def.pane, keyboard: false
    });
    marker._labelCandidate = { latlng, text: 'T', fontPx, quad: 4, angle: 0, order: 12, el: null, selector: '.mh-letter' };
    return marker;
  }
  // 注記ラベル（sys_name）
  const text = p.sys_name === null || p.sys_name === undefined ? '' : String(p.sys_name);
  if (!text) return null;
  const fontPx = mPx(def.fontM, 9, 60);
  const angle = def.rotate ? rotationOf(p) : 0;
  const html = '<span class="map-label" style="color:' + def.color + ';font-size:' + fontPx +
    'px;transform:' + quadTransform(def.quad, angle) + '">' + esc(text) + '</span>';
  const marker = L.marker(latlng, {
    icon: L.divIcon({ className: 'label-icon', html, iconSize: [0, 0], iconAnchor: [0, 0] }),
    pane: 'pane-' + def.pane, keyboard: false
  });
  marker._labelCandidate = {
    latlng, text, fontPx, quad: def.quad, angle,
    order: 13 - def.pane / 10, el: null, selector: '.map-label'
  };
  return marker;
}

/* ---------- レイヤ構築 ---------- */
const states = new Map();
function paneName(def) {
  const name = 'pane-' + def.pane;
  if (!map.getPane(name)) {
    const pane = map.createPane(name);
    pane.style.zIndex = def.pane;
  }
  return name;
}
function buildLineLayer(def, data) {
  const pane = paneName(def);
  const group = L.layerGroup();
  const features = [];
  for (const feature of data.features || []) {
    const p = feature.properties || {};
    let rule = null;
    if (def.type === 'pipe') {
      rule = pipeRule(p);
      if (!rule) continue;
    } else if (def.type === 'lateral') {
      rule = lateralRule(p);
      if (!rule) continue;
      rule = { color: rule.color, widthM: 0.15, dashM: rule.dashM };
    } else { // leader: 黒0.1mm実線
      rule = { color: '#000', widthM: 0, dashM: null };
    }
    /* 端部トリムはしない。管渠・取付管は終点（人孔）までそのまま繋ぐ */
    if (!feature.geometry) continue;
    features.push({ feature, rule, geom: feature.geometry });
  }
  const geoLayer = L.geoJSON(
    { type: 'FeatureCollection', features: features.map(f => ({ type: 'Feature', properties: f.feature.properties, geometry: f.geom, _rule: f.rule })) },
    {
      pane,
      style: (f) => def.type === 'leader' ? leaderStyle() : lineStyle(f._rule),
      onEachFeature: (f, layer) => layer.on('click', () => showAttributes(def.name, f.properties))
    }
  );
  group.addLayer(geoLayer);
  group._restyle = () => {
    if (def.type !== 'leader') geoLayer.setStyle((f) => lineStyle(f._rule));
  };
  if (def.type === 'pipe') {
    /* 流れ方向の矢印: 管渠が表示される全ズームで常時表示する。
       間引き・衝突回避の対象にせず、表示範囲による省略もしない。
       先端は人孔中心ではなく人孔記号の端（縁）に接する位置に置く
       （管渠終点から上流へ人孔の表示半径分戻す。人孔非表示のzoom14-16では終点）。
       管渠の線自体は人孔中心まで描画したまま。Canvasポリゴンで描くので全件でも重くならない。 */
    const arrowGroup = L.layerGroup();
    group.addLayer(arrowGroup);
    group._rebuildArrows = () => {
      arrowGroup.clearLayers();
      const scale = pxPerMeter();
      for (const { feature, rule } of features) {
        for (const part of lineParts(feature.geometry)) {
          if (part.length < 2) continue;
          const end = part[part.length - 1], prev = part[part.length - 2];
          /* 三角マーカー: size0.02m＋縁0.825m。実質の大きさは縁幅分として描く */
          const sizePx = arrowSizePx(rule);
          const sizeM = sizePx / scale;
          /* 進行方向の単位ベクトル（局所メートル座標） */
          const cosLat = Math.cos(end[1] * Math.PI / 180);
          let dx = (end[0] - prev[0]) * 111320 * cosLat;
          let dy = (end[1] - prev[1]) * 110540;
          const len = Math.hypot(dx, dy);
          if (!len) continue;
          dx /= len; dy /= len;
          /* arrowPolygonPoints の割合（底辺は先端から上流側0.8size、幅0.8size）。
             先端は管渠終点（人孔中心）から上流へ人孔の表示半径分戻し、人孔記号の端（縁）に接させる */
          const tipOffsetM = arrowTipOffsetPx(map.getZoom(), scale) / scale;
          const tipMx = -dx * tipOffsetM, tipMy = -dy * tipOffsetM;
          const baseCx = tipMx - dx * sizeM * 0.8, baseCy = tipMy - dy * sizeM * 0.8;
          const px = -dy * sizeM * 0.4, py = dx * sizeM * 0.4;
          const toLatLng = (mx, my) => [end[1] + my / 110540, end[0] + mx / (111320 * cosLat)];
          const latlngs = [toLatLng(tipMx, tipMy), toLatLng(baseCx + px, baseCy + py), toLatLng(baseCx - px, baseCy - py)];
          arrowGroup.addLayer(L.polygon(latlngs, {
            pane, interactive: false,
            color: rule.arrowColor, weight: 1, opacity: 1, lineJoin: 'miter',
            fillColor: rule.arrowColor, fillOpacity: 1
          }));
        }
      }
    };
  }
  return group;
}
function buildPointLayer(def, data) {
  paneName(def);
  const group = L.layerGroup();
  group._rebuild = () => {
    group.clearLayers();
    const bounds = map.getBounds().pad(0.15);
    let count = 0;
    for (const feature of data.features || []) {
      const c = feature.geometry && feature.geometry.coordinates;
      if (!c || !bounds.contains([c[1], c[0]])) continue;
      const marker = pointMarker(def, feature);
      if (!marker) continue;
      /* 注記はzoom19以上のみ表示し、被っていても全表示する（上限なし） */
      if (def.type === 'label' && map.getZoom() < 19 && ++count > 2000) continue;
      marker.on('click', () => showAttributes(def.name, feature.properties));
      group.addLayer(marker);
    }
  };
  return group;
}
function buildLayer(def, data) {
  return (def.type === 'pipe' || def.type === 'lateral' || def.type === 'leader')
    ? buildLineLayer(def, data) : buildPointLayer(def, data);
}
function collectLabelCandidates() {
  labelCandidates = [];
  for (const state of states.values()) {
    if (!state.layer || !map.hasLayer(state.layer)) continue;
    state.layer.eachLayer((sub) => {
      const markers = sub.eachLayer ? [] : [sub];
      if (sub.eachLayer) sub.eachLayer(m => markers.push(m));
      for (const m of markers) {
        if (m._labelCandidate) {
          const el = m.getElement && m.getElement();
          m._labelCandidate.el = el ? el.querySelector(m._labelCandidate.selector) : null;
          if (m._labelCandidate.el) labelCandidates.push(m._labelCandidate);
        }
      }
    });
  }
  resolveLabelCollisions();
}
function refreshLayer(state) {
  const { def } = state;
  const zoom = map.getZoom();
  const shouldShow = state.checked && zoom >= def.minZoom;
  if (shouldShow && !state.data && !state.loading) loadLayer(state);
  if (state.layer) {
    if (shouldShow && !map.hasLayer(state.layer)) state.layer.addTo(map);
    else if (!shouldShow && map.hasLayer(state.layer)) map.removeLayer(state.layer);
    if (shouldShow && map.hasLayer(state.layer)) {
      if (state.layer._rebuild) state.layer._rebuild();
      if (state.layer._restyle) state.layer._restyle();
      if (state.layer._rebuildArrows) state.layer._rebuildArrows();
    }
  }
  if (state.noteEl && !state.loading && !state.error) {
    state.noteEl.textContent = state.checked && zoom < def.minZoom
      ? '（zoom' + def.minZoom + '以上で表示）' : '';
    state.noteEl.className = 'layer-note';
  }
  updateZoomHint();
}
function refreshAll() {
  for (const state of states.values()) refreshLayer(state);
  collectLabelCandidates();
}
/* 公開先（geospatial.jp）へ全レイヤを同時取得すると接続失敗が頻発するため、
   同時取得は2件までとし、失敗したら間隔を空けて自動再試行する。
   順番は表示開始ズームが小さいレイヤ（管渠→処理場→人孔・ます・取付管→注記）から。 */
const loadQueue = [];
let activeLoads = 0;
function loadLayer(state) {
  state.loading = true;
  state.error = false;
  state.noteEl.textContent = '（読み込み中…）';
  state.noteEl.className = 'layer-note loading';
  loadQueue.push(state);
  loadQueue.sort((a, b) => a.def.minZoom - b.def.minZoom);
  pumpLoadQueue();
}
function pumpLoadQueue() {
  while (activeLoads < 2 && loadQueue.length) {
    const state = loadQueue.shift();
    activeLoads++;
    fetchLayerWithRetry(state).finally(() => {
      activeLoads--;
      pumpLoadQueue();
    });
  }
}
async function fetchLayerWithRetry(state) {
  const waits = [0, 1000, 2000, 4000];
  for (let attempt = 0; attempt < waits.length; attempt++) {
    if (waits[attempt]) {
      state.noteEl.textContent = '（読み込み再試行中… ' + attempt + '/' + (waits.length - 1) + '）';
      await new Promise(resolve => setTimeout(resolve, waits[attempt]));
    }
    try {
      const res = await fetch(state.def.url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      state.data = await res.json();
      state.layer = buildLayer(state.def, state.data);
      state.error = false;
      state.loading = false;
      refreshAll();
      return;
    } catch (e) {
      if (attempt === waits.length - 1) {
        state.error = true;
        state.loading = false;
        state.noteEl.textContent = '（読み込み失敗：公開先に接続できません）';
        state.noteEl.className = 'layer-note error';
      }
    }
  }
}
const zoomHint = document.getElementById('zoomHint');
function updateZoomHint() {
  const zoom = map.getZoom();
  const waiting = [...states.values()].filter(s => s.checked && zoom < s.def.minZoom);
  if (!waiting.length) {
    zoomHint.textContent = 'zoom' + zoom + '（最大zoom22まで拡大できます）';
    zoomHint.hidden = false;
    return;
  }
  const next = Math.min(...waiting.map(s => s.def.minZoom));
  zoomHint.textContent = '拡大すると表示されます（次のレイヤは zoom' + next + ' から／最大zoom22）';
  zoomHint.hidden = false;
}

/* ---------- 凡例（地図と同じ生成関数で描く。凡例専用の近似描画は無い） ---------- */
/* 凡例の表示倍率（px/m）。記号・線・矢印・色・線種は地図と全く同じ関数・同じルール判定で作る */
const LEGEND_SCALE = 18;
const LEGEND_LINE_SCALE = 10;
function legendLineSvg(style, arrowColor) {
  const w = 46, h = 16, y = h / 2;
  const dash = style.dashArray ? ' stroke-dasharray="' + style.dashArray + '"' : '';
  let arrow = '';
  let x2 = w - 1;
  if (arrowColor) {
    const size = 14;
    const pts = arrowPolygonPoints(size)
      .map(pt => (pt[0] + w - 1 - size) + ',' + (pt[1] + y - size / 2)).join(' ');
    arrow = '<polygon points="' + pts + '" fill="' + arrowColor + '" stroke="' + arrowColor + '" stroke-linejoin="miter"/>';
    x2 = w - 1 - size * 0.8;
  }
  return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
    '<line x1="1" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" stroke="' + style.color +
    '" stroke-width="' + style.weight + '" stroke-linecap="' + style.lineCap + '"' + dash + '/>' + arrow + '</svg>';
}
function legendPipeLine(p) {
  const rule = pipeRule(p);
  return legendLineSvg(lineStyle(rule, LEGEND_LINE_SCALE), rule.arrowColor);
}
function legendItem(symbolHtml, text) {
  return '<li><span class="legend-sym">' + symbolHtml + '</span><span>' + esc(text) + '</span></li>';
}
function buildLegend() {
  const svc = { '使用状態': '供用施設', '排除区分': '分流式汚水', sys_angle: 0 };
  const mh = (type) => manholeSymbolHtml(Object.assign({}, svc, { '人孔型式': type, '人孔機能': '' }), LEGEND_SCALE).html;
  const basin = (cls) => basinSymbolHtml(Object.assign({}, svc, { 'ます分類': cls }), LEGEND_SCALE).html;
  const lateral = (p) => {
    const r = lateralRule(p);
    return legendLineSvg(lineStyle({ color: r.color, widthM: 0.15, dashM: r.dashM }, LEGEND_LINE_SCALE), null);
  };
  const labelSample = (def, text) => '<span class="legend-label" style="color:' + def.color +
    ';font-size:' + mPx(def.fontM, 9, 60, 12) + 'px">' + esc(text) + '</span>';
  const sections = [
    ['色分け（排除区分・供用施設）', Object.keys(EXCLUSION_COLORS).map(name =>
      legendItem(legendPipeLine({ '使用状態': '供用施設', '幹枝区分': '幹線', '排除区分': name }), name))],
    ['色分け（使用状態・供用施設以外）', Object.keys(STATUS_COLORS).map(name =>
      legendItem(legendPipeLine({ '使用状態': name }), name))],
    ['管渠（流れ方向の矢印付き）', [
      legendItem(legendPipeLine({ '管機能': '圧送管', '使用状態': '供用施設', '排除区分': '分流式汚水' }), '圧送管（濃赤破線、矢印は排除区分色）'),
      legendItem(legendPipeLine({ '使用状態': '残置物件' }), '供用施設以外（使用状態色の点線）'),
      legendItem(legendPipeLine(Object.assign({}, svc, { '幹枝区分': '枝線' })), '枝線（排除区分色の実線）'),
      legendItem(legendPipeLine(Object.assign({}, svc, { '幹枝区分': '幹線' })), '幹線（排除区分色の実線）'),
      legendItem(legendPipeLine(Object.assign({}, svc, { '幹枝区分': '流域幹線' })), '流域幹線（排除区分色の破線）'),
      legendItem(legendPipeLine(Object.assign({}, svc, { '幹枝区分': '' })), '幹枝不明（細い破線）'),
      legendItem(arrowSvg(EXCLUSION_COLORS['分流式汚水'], 16), '流れ方向（終点の三角マーカー、人孔の端に接して常時表示）')
    ]],
    ['人孔（白塗り・条件色の縁、中文字あり）', [
      legendItem(mh('１号人孔'), '丸（Y・０〜７号、小口径、桝、その他、不明、特殊人孔（円形））'),
      legendItem(mh('特１人孔'), '角（特１〜特４、特殊人孔（角形））'),
      legendItem(mh('短形渠'), '五角（短形渠）'),
      legendItem(mh('小判形'), '小判（小判型）'),
      legendItem(mh('吐け口'), '半三角×2（吐け口）'),
      legendItem(mh('キャップ止め'), '線（キャップ止め）'),
      legendItem(mh('属性変化点'), '十角（属性変化点）'),
      legendItem(mh('ダミー人孔'), 'ダミー人孔（濃赤塗り円）'),
      '<li>中文字：ポンプ＝P、特１〜４＝１〜４、不明＝XX、その他＝OT、桝人孔＝V2、小口径＝V3</li>'
    ]],
    ['ます・取付管・処理場・注記', [
      legendItem(basin('公共汚水桝'), 'ます：公共汚水桝（排除区分色の塗り円）'),
      legendItem(basin('キャップ止'), 'ます：キャップ止（線）'),
      legendItem(basin('不明'), 'ます：不明（四角＋×）'),
      legendItem(lateral(svc), '取付管：供用施設（排除区分色の実線）'),
      legendItem(lateral({ '使用状態': '残置物件' }), '取付管：供用施設以外（使用状態色の点線状）'),
      legendItem(treatSymbolHtml(LEGEND_SCALE, 34).html, '処理場'),
      legendItem(legendLineSvg(leaderStyle(), null), '引出線（注記線、黒細線）'),
      legendItem(labelSample(LAYERS.pumpName, 'ポンプ名称'), '注記：ポンプ名称（濃赤）'),
      legendItem(labelSample(LAYERS.manholeGround, '47.765'), '注記：地盤高・管径・管高・取付管注記（濃灰）')
    ]]
  ];
  document.getElementById('legend').innerHTML = sections.map(([title, items]) =>
    '<h3>' + esc(title) + '</h3><ul class="legend">' + items.join('') + '</ul>').join('');
}
buildLegend();

/* ---------- レイヤパネル（QGISツリー） ---------- */
const tree = document.getElementById('layerTree');
function makeLayerRow(id) {
  const def = LAYERS[id];
  const row = document.createElement('label');
  row.className = 'layer-row';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox'; checkbox.checked = true;
  const note = document.createElement('span');
  note.className = 'layer-note';
  row.append(checkbox, document.createTextNode(' ' + def.name), note);
  const state = { def, checked: true, data: null, layer: null, loading: false, error: false, noteEl: note, checkbox };
  states.set(id, state);
  checkbox.addEventListener('change', () => { state.checked = checkbox.checked; refreshAll(); syncGroupChecks(); });
  return row;
}
function makeBasemapRow(def) {
  const row = document.createElement('label');
  row.className = 'layer-row';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox'; checkbox.checked = def.checked;
  row.append(checkbox, document.createTextNode(' ' + def.name));
  checkbox.addEventListener('change', () => {
    const layer = basemapLayers.get(def.id);
    if (checkbox.checked) layer.addTo(map); else map.removeLayer(layer);
    syncGroupChecks();
  });
  def._checkbox = checkbox;
  return row;
}
const groupChecks = [];
function buildTree(nodes, parentEl) {
  for (const node of nodes) {
    if (node.layers) {
      for (const id of node.layers) parentEl.appendChild(makeLayerRow(id));
      continue;
    }
    const div = document.createElement('div');
    div.className = 'group';
    const head = document.createElement('div');
    head.className = 'group-head';
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'group-toggle';
    toggleBtn.textContent = node.expanded ? '▼' : '▶';
    toggleBtn.setAttribute('aria-expanded', String(!!node.expanded));
    const label = document.createElement('label');
    const groupCheck = document.createElement('input');
    groupCheck.type = 'checkbox'; groupCheck.checked = true;
    label.append(groupCheck, document.createTextNode(' ' + node.name));
    head.append(toggleBtn, label);
    div.appendChild(head);
    const children = document.createElement('div');
    children.className = 'group-children';
    children.hidden = !node.expanded;
    div.appendChild(children);
    parentEl.appendChild(div);
    toggleBtn.addEventListener('click', () => {
      children.hidden = !children.hidden;
      toggleBtn.textContent = children.hidden ? '▶' : '▼';
      toggleBtn.setAttribute('aria-expanded', String(!children.hidden));
    });
    if (node.basemaps) {
      for (const def of BASEMAPS) children.appendChild(makeBasemapRow(def));
    } else if (node.children) {
      buildTree(node.children, children);
    }
    const entry = { node, groupCheck, div };
    groupChecks.push(entry);
    groupCheck.addEventListener('change', () => {
      const boxes = div.querySelectorAll('.group-children input[type=checkbox]');
      boxes.forEach(b => { if (b.checked !== groupCheck.checked) { b.checked = groupCheck.checked; b.dispatchEvent(new Event('change')); } });
      groupCheck.indeterminate = false;
    });
  }
}
function syncGroupChecks() {
  for (const { groupCheck, div } of groupChecks) {
    const boxes = [...div.querySelectorAll('.group-children .layer-row input[type=checkbox]')];
    if (!boxes.length) continue;
    groupCheck.checked = boxes.every(b => b.checked);
    groupCheck.indeterminate = !groupCheck.checked && boxes.some(b => b.checked);
  }
}
buildTree(TREE, tree);
syncGroupChecks();
map.on('zoomend moveend', refreshAll);
refreshAll();

/* スマホ: パネル折りたたみ */
const toggle = document.getElementById('panelToggle');
if (window.innerWidth <= 768) {
  document.body.classList.add('panel-closed');
  toggle.setAttribute('aria-expanded', 'false');
}
toggle.addEventListener('click', () => {
  const closed = document.body.classList.toggle('panel-closed');
  toggle.setAttribute('aria-expanded', String(!closed));
  setTimeout(() => map.invalidateSize(), 260);
});

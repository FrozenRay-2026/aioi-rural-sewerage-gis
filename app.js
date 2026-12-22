'use strict';
/* あいおい農業集落排水マップ
   データは複製・保存せず、公開先GeoJSONを直接参照する。
   レイヤ構成・図式は QGISプロジェクト Rural Sewerage.qgz を再現。 */
const RED = '#a0001e';
const BRANCH_RED = '#b7484b'; // rgb(183,72,75)
const BASE = 'https://www.geospatial.jp/ckan/dataset/b0b601cf-70cb-4dcd-be5f-7d1742dd8fc3/resource/';
const url = (id, file) => BASE + id + '/download/' + file;

/* minZoom: QGIS scale visibility 目安（管渠・処理場14 / 人孔・ます・取付管16 / 引出線・注記17） */
const GROUPS = [
  { id: 'manhole', name: '人孔', layers: [
    { id: 'manhole', name: '人孔', type: 'manhole', minZoom: 16, pane: 640,
      url: url('9c74d0c3-8b0d-458f-a011-9e31349ebd32', 'manhole.geojson') },
    { id: 'manholeLeader', name: '人孔_引出線', type: 'leader', minZoom: 17, pane: 610,
      url: url('4a9f4188-f7ef-421f-b703-cc7c1103fbc5', 'manholeleader.geojson') },
    { id: 'pumpName', name: '人孔_ポンプ名称', type: 'label', labelClass: 'pump', minZoom: 17, pane: 660,
      url: url('0824df62-bd2e-43d7-af00-29488910a958', 'pumpname.geojson') },
    { id: 'manholeGround', name: '人孔_地盤高(注意)', type: 'label', labelClass: 'gray', minZoom: 17, pane: 660,
      url: url('5e8342ca-180b-4fd8-8584-e2dea7857627', 'manholegroundlevel.geojson') }
  ]},
  { id: 'pipe', name: '管渠', layers: [
    { id: 'pipe', name: '管渠', type: 'pipe', minZoom: 14, pane: 600,
      url: url('5fc0d2f5-6e8b-47de-9cea-bacc7f746715', 'pipe.geojson') },
    { id: 'pipeLeader', name: '管渠_引出線', type: 'leader', minZoom: 17, pane: 610,
      url: url('fe3b257c-1414-4cf3-ac94-90ccb4cac540', 'pipeleader.geojson') },
    { id: 'pipeDiameter', name: '管渠_管径', type: 'label', labelClass: 'gray', minZoom: 17, pane: 660,
      url: url('81ef9233-94cd-4c07-b435-32b6fabd066a', 'pipediameter.geojson') },
    { id: 'pipeUpper', name: '管渠_上管高(注意)', type: 'label', labelClass: 'gray', minZoom: 17, pane: 660,
      url: url('f747923f-094d-4826-bbba-45a4e9c6d51e', 'pipeupperinvert.geojson') },
    { id: 'pipeLower', name: '管渠_下管高(注意)', type: 'label', labelClass: 'gray', minZoom: 17, pane: 660,
      url: url('729d9777-20bf-41cf-ba5e-c5321620644b', 'pipelowerinvert.geojson') }
  ]},
  { id: 'basin', name: 'ます', layers: [
    { id: 'basin', name: 'ます', type: 'basin', minZoom: 16, pane: 630,
      url: url('b889b69f-38d3-49f0-a9ee-fbea12556a7b', 'basin.geojson') }
  ]},
  { id: 'lateral', name: '取付管', layers: [
    { id: 'lateral', name: '取付管', type: 'lateral', minZoom: 16, pane: 620,
      url: url('4f9f9782-98af-4ea3-a8f8-7870ad0a00a7', 'lateral.geojson') },
    { id: 'lateralAttr', name: '取付管注記属性', type: 'label', labelClass: 'gray', minZoom: 17, pane: 660,
      url: url('c6f20918-223f-4aab-b140-7c6c1f70f8e6', 'lateralattribute.geojson') }
  ]},
  { id: 'treat', name: '処理場', layers: [
    { id: 'treat', name: '処理場', type: 'treat', minZoom: 14, pane: 650,
      url: url('50d8b52d-b44a-4d85-8eed-622fc17d4aa2', 'treatplant.geojson') }
  ]}
];

const BASEMAPS = [
  { id: 'osm', name: 'OpenStreetMap', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19 },
  { id: 'pale', name: '地理院淡色地図', url: 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>', maxZoom: 18 },
  { id: 'photo', name: '地理院全国最新写真', url: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>', maxZoom: 18 },
  { id: 'cs', name: '兵庫県50cmメッシュCS立体図', url: 'https://rinya-hyogo.geospatial.jp/2023/rinya/tile/csmap/{z}/{x}/{y}.png',
    attribution: '兵庫県50cmメッシュCS立体図', maxZoom: 18 }
];

const map = L.map('map', { renderer: L.canvas({ padding: 0.5 }), zoomControl: true });
map.fitBounds([[34.764, 134.414], [34.894, 134.479]]);
L.control.scale({ imperial: false }).addTo(map);

let currentBase = null;
function setBasemap(def) {
  if (currentBase) map.removeLayer(currentBase);
  currentBase = L.tileLayer(def.url, { attribution: def.attribution, maxZoom: def.maxZoom }).addTo(map);
}
const basemapBox = document.getElementById('basemaps');
BASEMAPS.forEach((def, i) => {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'radio'; input.name = 'basemap'; input.value = def.id; input.checked = i === 0;
  input.addEventListener('change', () => setBasemap(def));
  label.append(input, document.createTextNode(' ' + def.name));
  basemapBox.appendChild(label);
});
setBasemap(BASEMAPS[0]);

/* ---------- 属性パネル ---------- */
const attrPanel = document.getElementById('attrPanel');
const attrTitle = document.getElementById('attrTitle');
const attrBody = document.getElementById('attrBody');
document.getElementById('attrClose').addEventListener('click', () => { attrPanel.hidden = true; });
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function showAttributes(layerName, props) {
  attrTitle.textContent = layerName + ' の属性';
  const rows = Object.entries(props || {})
    .map(([k, v]) => '<tr><th>' + esc(k) + '</th><td>' + esc(v === null || v === undefined ? '' : v) + '</td></tr>')
    .join('');
  attrBody.innerHTML = '<table>' + (rows || '<tr><td>属性がありません</td></tr>') + '</table>';
  attrPanel.hidden = false;
}

/* ---------- 図式 ---------- */
function pipeStyle(feature) {
  const p = feature.properties || {};
  const base = { color: RED, weight: 2.5, opacity: 0.95 };
  if (p['管機能'] === '圧送管') return Object.assign(base, { dashArray: '8 5' });
  if (p['使用状態'] !== '供用施設') return Object.assign(base, { dashArray: '1 5', lineCap: 'round' });
  if (p['幹枝区分'] === '枝線') return Object.assign(base, { color: BRANCH_RED, weight: 2 });
  if (p['幹枝区分'] === '幹線') return base;
  if (p['幹枝区分'] === '流域幹線') return Object.assign(base, { dashArray: '10 5', weight: 3 });
  return Object.assign(base, { dashArray: '6 5', weight: 1.6 }); // 幹枝不明
}
function manholeSymbol(props) {
  const type = String(props['人孔型式'] || '');
  const func = String(props['人孔機能'] || '');
  let shape = 'circle';
  if (type.startsWith('ダミー')) return '<div class="mh dummy"></div>';
  if (/^特[１２３４]/.test(type) || type.startsWith('特殊人孔（角形）')) shape = 'square';
  else if (type.startsWith('短')) shape = 'pentagon';
  else if (type.startsWith('小判')) shape = 'oval';
  else if (type.startsWith('吐け口')) shape = 'triangle';
  else if (type.startsWith('キャップ')) shape = 'line-symbol';
  else if (type.startsWith('属性')) shape = 'decagon';
  let letter = '';
  if (func.includes('ポンプ')) letter = 'P';
  else if (shape !== 'line-symbol') letter = type.charAt(0);
  return '<div class="mh ' + shape + '">' + esc(letter) + '</div>';
}
function basinSymbol(props) {
  const cls = String(props['ます分類'] || '');
  if (cls === 'キャップ止') return '<div class="basin-cap"></div>';
  if (cls === '不明') return '<div class="basin-unknown">×</div>';
  return '<div class="basin-filled"></div>';
}
function pointIcon(def, feature) {
  const p = feature.properties || {};
  if (def.type === 'manhole') {
    return L.divIcon({ className: 'mh-wrap', html: manholeSymbol(p), iconSize: [22, 18], iconAnchor: [11, 9] });
  }
  if (def.type === 'basin') {
    return L.divIcon({ className: 'mh-wrap', html: basinSymbol(p), iconSize: [16, 16], iconAnchor: [8, 8] });
  }
  if (def.type === 'treat') {
    return L.divIcon({ className: 'mh-wrap', html: '<div class="treat-symbol">T</div>', iconSize: [30, 30], iconAnchor: [15, 15] });
  }
  // label: sys_name を表示
  return L.divIcon({
    className: 'label-text ' + (def.labelClass || 'gray'),
    html: esc(p.sys_name === null || p.sys_name === undefined ? '' : p.sys_name),
    iconSize: null, iconAnchor: [0, 6]
  });
}
function featureVisible(def, feature) {
  if (def.type === 'basin') return (feature.properties || {})['使用状態'] === '供用施設';
  return true;
}

/* ---------- レイヤ管理（遅延読み込み） ---------- */
const states = new Map(); // id -> {def, checked, data, layer, loading, noteEl, checkbox}
function paneName(def) {
  const name = 'pane-' + def.pane;
  if (!map.getPane(name)) {
    const pane = map.createPane(name);
    pane.style.zIndex = def.pane;
  }
  return name;
}
function buildLayer(def, data) {
  const pane = paneName(def);
  if (def.type === 'pipe' || def.type === 'lateral' || def.type === 'leader') {
    const style = def.type === 'pipe' ? pipeStyle
      : def.type === 'lateral' ? () => ({ color: RED, weight: 1.6, opacity: 0.95 })
      : () => ({ color: '#000', weight: 0.8, opacity: 0.9 });
    return L.geoJSON(data, {
      pane,
      style,
      onEachFeature: (feature, layer) => layer.on('click', () => showAttributes(def.name, feature.properties))
    });
  }
  // 点・注記は表示範囲内だけ描画（地物数が多いため）
  const group = L.layerGroup();
  group._rebuild = () => {
    group.clearLayers();
    const bounds = map.getBounds().pad(0.15);
    for (const feature of data.features || []) {
      if (!featureVisible(def, feature)) continue;
      const c = feature.geometry && feature.geometry.coordinates;
      if (!c || !bounds.contains([c[1], c[0]])) continue;
      const marker = L.marker([c[1], c[0]], { icon: pointIcon(def, feature), pane, keyboard: false });
      marker.on('click', () => showAttributes(def.name, feature.properties));
      group.addLayer(marker);
    }
  };
  return group;
}
function refreshLayer(state) {
  const { def } = state;
  const zoom = map.getZoom();
  const shouldShow = state.checked && zoom >= def.minZoom;
  if (shouldShow && !state.data && !state.loading) loadLayer(state);
  if (state.layer) {
    if (shouldShow && !map.hasLayer(state.layer)) {
      state.layer.addTo(map);
      if (state.layer._rebuild) state.layer._rebuild();
    } else if (!shouldShow && map.hasLayer(state.layer)) {
      map.removeLayer(state.layer);
    } else if (shouldShow && state.layer._rebuild) {
      state.layer._rebuild();
    }
  }
  if (state.noteEl && !state.loading && !state.error) {
    state.noteEl.textContent = state.checked && zoom < def.minZoom
      ? '（zoom' + def.minZoom + '以上で表示）' : '';
    state.noteEl.className = 'layer-note';
  }
  updateZoomHint();
}
async function loadLayer(state) {
  state.loading = true;
  state.noteEl.textContent = '（読み込み中…）';
  state.noteEl.className = 'layer-note loading';
  try {
    const res = await fetch(state.def.url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    state.data = await res.json();
    state.layer = buildLayer(state.def, state.data);
    state.error = false;
  } catch (e) {
    state.error = true;
    state.noteEl.textContent = '（読み込み失敗：公開先に接続できません）';
    state.noteEl.className = 'layer-note error';
  } finally {
    state.loading = false;
    if (!state.error) refreshLayer(state);
  }
}
const zoomHint = document.getElementById('zoomHint');
function updateZoomHint() {
  const zoom = map.getZoom();
  const waiting = [...states.values()].filter(s => s.checked && zoom < s.def.minZoom);
  if (!waiting.length) { zoomHint.hidden = true; return; }
  const next = Math.min(...waiting.map(s => s.def.minZoom));
  zoomHint.textContent = '拡大すると表示されます（次のレイヤは zoom' + next + ' から）';
  zoomHint.hidden = false;
}

/* ---------- レイヤパネル ---------- */
const tree = document.getElementById('layerTree');
for (const group of GROUPS) {
  const groupDiv = document.createElement('div');
  groupDiv.className = 'group';
  const groupLabel = document.createElement('label');
  const groupCheck = document.createElement('input');
  groupCheck.type = 'checkbox'; groupCheck.checked = true;
  groupLabel.append(groupCheck, document.createTextNode(' ' + group.name));
  groupDiv.appendChild(groupLabel);
  const children = document.createElement('div');
  children.className = 'group-children';
  groupDiv.appendChild(children);
  tree.appendChild(groupDiv);

  const childStates = [];
  for (const def of group.layers) {
    const row = document.createElement('label');
    row.className = 'layer-row';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox'; checkbox.checked = true;
    const note = document.createElement('span');
    note.className = 'layer-note';
    row.append(checkbox, document.createTextNode(' ' + def.name), note);
    children.appendChild(row);
    const state = { def, checked: true, data: null, layer: null, loading: false, error: false, noteEl: note, checkbox };
    states.set(def.id, state);
    childStates.push(state);
    checkbox.addEventListener('change', () => {
      state.checked = checkbox.checked;
      groupCheck.checked = childStates.every(s => s.checked);
      groupCheck.indeterminate = !groupCheck.checked && childStates.some(s => s.checked);
      refreshLayer(state);
    });
  }
  groupCheck.addEventListener('change', () => {
    for (const state of childStates) {
      state.checked = groupCheck.checked;
      state.checkbox.checked = groupCheck.checked;
      refreshLayer(state);
    }
    groupCheck.indeterminate = false;
  });
}
map.on('zoomend moveend', () => { for (const state of states.values()) refreshLayer(state); });
for (const state of states.values()) refreshLayer(state);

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

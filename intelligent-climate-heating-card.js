const climateCardTag = 'intelligent-climate-heating-card';
const climateCardVersion = '1.4.0';

// Keep an active request until the target is reached.
function radiatorDemand(state, previous) {
  if (!state || ['unknown', 'unavailable'].includes(state.state)) return null;
  if (state.state !== 'heat') return false;
  const { current_temperature: current, temperature: target } = state.attributes ?? {};
  if (!Number.isFinite(current) || !Number.isFinite(target)) return null;
  return previous === true ? current < target : current <= target - 0.5;
}

class IntelligentClimateHeatingCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.generation = 0;
    this.tiles = [];
    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; padding:24px 16px; box-sizing:border-box; }
        ha-card { max-width:1100px; margin:0 auto; padding:22px; border-radius:22px;
          color:var(--primary-text-color); background:rgba(15,17,21,.78); overflow:hidden; }
        h2 { margin:0 0 16px; font-size:1.35rem; }
        h3 { margin:0 0 10px; font-size:1rem; }
        section { margin:0 0 12px; padding:14px; border:1px solid #ffffff20;
          background:#ffffff08; border-radius:16px; }
        .tiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); gap:10px; }
        details { padding:12px 14px; border:1px solid #ffffff20; border-radius:14px; }
        summary { cursor:pointer; font-weight:600; }
        dl { max-width:660px; display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr); gap:5px 16px; }
        dt, dd { overflow-wrap:anywhere; padding:4px 0; border-bottom:1px solid #ffffff16; }
        dt { color:var(--secondary-text-color); }
        dd { margin:0; }
        header { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:16px; }
        header h2 { margin:0; }
        header ha-icon { color:var(--primary-color); }
        .version { margin-left:auto; color:var(--secondary-text-color); font-size:.8rem; }
        .battery { display:flex; align-items:center; gap:7px; padding:9px 14px;
          margin:0 0 10px; border:1px solid #ffffff20; border-radius:14px; }
        .battery[data-low="true"] { color:var(--warning-color, #ffcb80); }
        [hidden] { display:none !important; }
      
/* Casa Glass */
:host {
  --cg-surface: radial-gradient(ellipse at 23% -18%, #ffffff44, transparent 58%),
    linear-gradient(148deg, #303035ed, #141418ed 76%);
  --cg-gold: radial-gradient(ellipse at 25% -15%, #fff3cc66, transparent 58%),
    linear-gradient(145deg, #965f1d, #412506);
  --cg-rim: inset 0 2px 3px #ffffff65, inset 0 -4px 10px #0005,
    inset 0 0 0 3px #ffffff08, 0 5px 14px #0003;
}
button:focus-visible, input:focus-visible, select:focus-visible, summary:focus-visible {
  outline: 2px solid #ffdb97; outline-offset: -3px;
}
.tiles > *, details, .battery {
  background: var(--cg-surface); border: 1px solid #fff0d64d;
  border-radius: 26px; box-shadow: var(--cg-rim); color: #fffaf4;
}

ha-card { display:block; box-sizing:border-box; max-width:1240px; background:#11111655; color:#fff8ee; border:0; box-shadow:none; }
header ha-icon { color:#ffcf80; }
section { padding:0; background:transparent; border:0; margin-bottom:22px; }
h3 { font-size:1.1rem; padding-left:6px; }
.tiles { gap:16px; grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr)); }
.tiles > * {
  padding:12px; display:block; min-width:0; box-sizing:border-box; --ha-card-background:transparent;
  --ha-card-border-width:0px; --ha-card-box-shadow:none;
  --primary-text-color:#fffaf4; --secondary-text-color:#ded9d3;
}
.tiles > [data-casa-mode="cooling"] {
  background:radial-gradient(ellipse at 23% -18%,#ffffff55,transparent 58%),linear-gradient(145deg,#235575,#102334);
  border-color:#8ad6ff; --primary-color:#a6e2ff;
}
.tiles > [data-casa-mode="heating"] {
  background:var(--cg-gold); border-color:#ffda8b; --primary-color:#ffdc91;
}
@media (max-width:700px) { :host { padding:8px; } ha-card { padding:12px; } .tiles > * { padding:6px; } }
</style>
      <ha-card>
        <header><ha-icon icon="mdi:home-thermometer-outline"></ha-icon><h2>Klíma és fűtés</h2><span class="version">v${climateCardVersion}</span></header>
        <div class="groups"></div>
        <div class="battery" role="status"><ha-icon icon="mdi:battery"></ha-icon><strong></strong></div>
        <details><summary>Aqara E1 adatai</summary><dl></dl></details>
      </ha-card>`;
  }

  static getStubConfig() { return {}; }

  setConfig(config) {
    const groups = [
      ['Klímák', config.ac_entities ?? ['climate.etkezo_klima', 'climate.halo_klima'], true],
      ['Központi fűtés', config.heating_entities ?? ['climate.h_c_vezerlo_foldszint', 'climate.h_c_vezerlo_emelet'], false],
      ['Radiátor', config.radiator ? [config.radiator] : [], false],
    ];
    for (const [, ids] of groups) {
      if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string' || !/^climate\.[a-z0-9_]+$/.test(id))) {
        throw new Error('A klíma- és fűtésentitásoknak climate. kezdetű azonosítók kellenek.');
      }
    }
    this.groups = groups;
    this.radiator = groups[2][1][0];
    this.shadowRoot.querySelector('.battery').hidden = !this.radiator;
    this.shadowRoot.querySelector('details').hidden = !this.radiator;
    this.radiatorSnapshot = undefined;
    this.demand = null;
    this.renderTiles(groups, ++this.generation);
    this.refresh();
  }

  set hass(value) {
    this.homeAssistant = value;
    this.refresh();
  }

  getCardSize() { return 7; }

  async renderTiles(groups, generation) {
    const container = this.shadowRoot.querySelector('.groups');
    container.replaceChildren();
    this.tiles = [];
    try {
      const helpers = await window.loadCardHelpers();
      if (generation !== this.generation) return;
      for (const [label, ids, withModes] of groups) {
        if (!ids.length) continue;
        const heading = document.createElement('h3');
        heading.textContent = label;
        const grid = document.createElement('div');
        grid.className = 'tiles';
        for (const id of new Set(ids)) {
          const tile = helpers.createCardElement({type: 'tile', entity: id, features: [
            {type: 'target-temperature'},
            ...(withModes ? [{type: 'climate-hvac-modes', hvac_modes: ['off', 'cool', 'heat']}] : []),
          ]});
          tile.dataset.casaEntity = id;
          this.tiles.push(tile);
          grid.append(tile);
        }
        const section = document.createElement('section');
        section.append(heading, grid);
        container.append(section);
      }
      this.refresh();
    } catch (error) {
      if (generation !== this.generation) return;
      container.textContent = 'A Home Assistant vezérlőkártyái nem tölthetők be.';
      console.error(climateCardTag, error);
    }
  }

  refresh() {
    const hass = this.homeAssistant;
    if (!hass) return;
    for (const tile of this.tiles) {
      tile.hass = hass;
      const climate = hass.states?.[tile.dataset.casaEntity];
      const action = climate?.attributes?.hvac_action;
      const active = climate && !['off', 'unavailable', 'unknown'].includes(climate.state);
      const mode = active && ['cooling', 'heating'].includes(action) ? action : 'idle';
      if (tile.dataset.casaMode !== mode) tile.dataset.casaMode = mode;
    }
    if (!this.radiator) return;

    const state = hass.states[this.radiator];
    const device = hass.entities?.[this.radiator]?.device_id;
    const siblings = device ? Object.entries(hass.entities)
      .filter(([id, entry]) => id !== this.radiator && entry.device_id === device && hass.states[id])
      .map(([id]) => hass.states[id]) : [];
    const batteries = siblings.filter(item => item.entity_id.startsWith('sensor.') &&
      item.attributes.unit_of_measurement === '%');
    const battery = batteries.find(item => item.attributes.device_class === 'battery') ??
      batteries.find(item => /battery|akku|elem/i.test(item.entity_id + ' ' + (item.attributes.friendly_name ?? '')));
    const percent = battery && /^\d+(?:\.\d+)?$/.test(battery.state) ? Number(battery.state) : null;
    const batteryRow = this.shadowRoot.querySelector('.battery');
    const low = percent !== null && percent <= 15;
    batteryRow.dataset.low = String(low);
    batteryRow.querySelector('ha-icon').setAttribute('icon', low ? 'mdi:battery-alert' : 'mdi:battery');
    batteryRow.querySelector('strong').textContent = percent === null ? 'Aqara E1 · Elemadat nem elérhető' :
      `Aqara E1 · Elem: ${percent.toLocaleString('hu-HU')} %`;
    const descriptions = {
      current_temperature: 'Mért hőmérséklet', temperature: 'Célhőmérséklet',
      hvac_action: 'Fűtési állapot', hvac_modes: 'Elérhető üzemmódok',
      min_temp: 'Minimum célhőmérséklet', max_temp: 'Maximum célhőmérséklet',
      temperature_unit: 'Mértékegység', friendly_name: 'Eszköz neve', supported_features: 'Funkciók kódja',
    };
    const temperatureUnit = hass.config?.unit_system?.temperature ?? '°C';
    const format = (value, unit) => value == null ? '—' :
      typeof value === 'object' ? JSON.stringify(value) : unit ? `${value} ${unit}` : String(value);
    this.demand = radiatorDemand(state, this.demand);
    const demandLabel = this.demand == null ? 'Nincs elegendő adat' :
      this.demand ? 'Fűtést kér' : 'Nem kér fűtést';
    this.shadowRoot.querySelector('summary').textContent = 'Aqara E1 adatai · ' + demandLabel;
    const rows = [
      ['Számított fűtési igény', demandLabel],
      ['Állapot', state?.state ?? 'Nem elérhető'],
      ...Object.entries(state?.attributes ?? {}).map(([key, value]) => [
        descriptions[key] ?? key,
        format(value, ['current_temperature', 'temperature', 'min_temp', 'max_temp', 'target_temp_step'].includes(key) ? temperatureUnit : undefined),
      ]),
      ...siblings.map(item => [
        item.attributes.friendly_name ?? item.entity_id,
        format(item.state, item.attributes.unit_of_measurement),
      ]),
    ];
    const snapshot = JSON.stringify(rows);
    if (snapshot === this.radiatorSnapshot) return;
    this.radiatorSnapshot = snapshot;
    const list = this.shadowRoot.querySelector('dl');
    list.replaceChildren();
    for (const [label, value] of rows) {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      list.append(term, detail);
    }
  }
}

if (!customElements.get(climateCardTag)) {
  customElements.define(climateCardTag, IntelligentClimateHeatingCard);
  (window.customCards ??= []).push({
    type: climateCardTag, name: 'Intelligens klíma- és fűtésvezérlés', preview: false,
    description: 'Klímák, központi fűtés és Aqara radiátortermosztát egy nézetben.',
  });
}

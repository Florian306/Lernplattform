(function () {
  "use strict";

  window.KompendiumBlocks = window.KompendiumBlocks || {};

  var BASE_MAPS = {
    physical: {
      label: "Physisch (Relief)",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}",
      attr: "Esri World Physical",
      maxZoom: 8
    },
    topo: {
      label: "Topographisch",
      url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
      attr: "OpenTopoMap",
      maxZoom: 15
    },
    satellite: {
      label: "Satellit",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attr: "Esri World Imagery",
      maxZoom: 17
    },
    blank: {
      label: "Stumme Karte",
      url: "https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png",
      attr: "CARTO",
      maxZoom: 16
    }
  };

  // Curated world resources dataset (ores, fossil fuels, rare earths, lithium)
  var RESOURCES_DATA = [
    { name: "Ruhrgebiet", type: "Kohle", cat: "coal", lat: 51.48, lon: 7.22, info: "Historisches Steinkohle- und Industriezentrum Deutschlands." },
    { name: "Lausitz / Rheinland", type: "Braunkohle", cat: "coal", lat: 51.6, lon: 14.3, info: "Große Braunkohletagebaue in Mitteleuropa." },
    { name: "Kiruna (Schweden)", type: "Eisenerz", cat: "ore", lat: 67.85, lon: 20.22, info: "Eines der größten untertägigen Eisenerzbergwerke Europas." },
    { name: "Nordsee (Brent/Ekofisk)", type: "Erdöl & Erdgas", cat: "oil", lat: 57.5, lon: 2.5, info: "Wichtige Offshore-Förderregion für Europa (Norwegen/UK)." },
    { name: "Persischer Golf", type: "Erdöl & Erdgas", cat: "oil", lat: 26.5, lon: 51.5, info: "Weltweit größte nachgewiesene Erdölreserven." },
    { name: "Westsibirien", type: "Erdgas & Erdöl", cat: "oil", lat: 63.0, lon: 74.0, info: "Riesige Erdgas- und Erdölfelder in Russland." },
    { name: "Texas / Golf von Mexiko", type: "Erdöl & Erdgas", cat: "oil", lat: 29.5, lon: -95.0, info: "Zentrale Förderregion Nordamerikas (inkl. Fracking)." },
    { name: "Appalachen (USA)", type: "Steinkohle", cat: "coal", lat: 38.0, lon: -81.0, info: "Traditionelles Steinkohlerevier der USA." },
    { name: "Lithium-Dreieck (Anden)", type: "Lithium", cat: "tech", lat: -22.5, lon: -67.5, info: "Chile, Bolivien & Argentinien: über 50 % der weltweiten Lithiumreserven (Salzseen)." },
    { name: "Atacama (Chile)", type: "Kupfer", cat: "ore", lat: -24.2, lon: -69.0, info: "Chile ist der weltweit größte Kupferproduzent (z. B. Escondida)." },
    { name: "Carajás (Brasilien)", type: "Eisenerz", cat: "ore", lat: -6.06, lon: -50.17, info: "Einer der größten Eisenerz-Tagebaue der Welt im Amazonasbecken." },
    { name: "Katanga (DR Kongo)", type: "Kobalt & Kupfer", cat: "tech", lat: -10.7, lon: 26.2, info: "Über 65 % des weltweiten Kobalts (wichtig für Akkus) stammen aus dieser Region." },
    { name: "Witwatersrand (Südafrika)", type: "Gold & Platin", cat: "ore", lat: -26.2, lon: 27.9, info: "Historisch bedeutendste Gold- und Platinregion der Erde." },
    { name: "Nigerdelta (Nigeria)", type: "Erdöl", cat: "oil", lat: 5.0, lon: 6.2, info: "Größte Erdölförderregion Afrikas, stark von Umweltproblemen betroffen." },
    { name: "Bayan Obo (Innere Mongolei)", type: "Seltene Erden", cat: "tech", lat: 41.8, lon: 109.9, info: "Weltweit größtes Vorkommen an Seltenen Erden (China dominiert den Markt)." },
    { name: "Shanxi (China)", type: "Steinkohle", cat: "coal", lat: 37.8, lon: 112.5, info: "Wichtigste Kohleregion des größten Kohleproduzenten der Welt." },
    { name: "Pilbara (Westaustralien)", type: "Eisenerz & Lithium", cat: "ore", lat: -22.3, lon: 118.5, info: "Australien ist weltweit führend bei Eisenerz- und Lithium-Exporten." },
    { name: "Queensland (Australien)", type: "Steinkohle & Bauxit", cat: "coal", lat: -22.0, lon: 148.0, info: "Bedeutender Exporteur von Kohle und Bauxit (für Aluminium)." },
    { name: "Sulawesi (Indonesien)", type: "Nickel", cat: "tech", lat: -2.5, lon: 121.3, info: "Indonesien liefert über die Hälfte des weltweiten Nickels (Batterien/Edelstahl)." },
    { name: "Athabasca (Kanada)", type: "Ölsande & Uran", cat: "oil", lat: 57.0, lon: -111.5, info: "Riesige Ölsandvorkommen; in Saskatchewan zudem wichtige Uranminen." }
  ];

  var TECTONIC_LINES = [
    { name: "Pazifischer Feuerring (West)", type: "Subduktionszone / Vulkane", color: "#B91C1C", coords: [[60, 165], [50, 155], [40, 143], [30, 132], [15, 122], [0, 126], [-8, 115], [-10, 150], [-20, 170], [-42, 173]] },
    { name: "Pazifischer Feuerring (Ost / Anden)", type: "Subduktionszone / Anden", color: "#B91C1C", coords: [[60, -150], [50, -130], [38, -122], [20, -105], [5, -78], [-15, -75], [-35, -72], [-55, -70]] },
    { name: "Mittelatlantischer Rücken", type: "Divergierende Plattengrenze (Seafloor Spreading)", color: "#D97706", coords: [[72, 2], [65, -18], [50, -30], [35, -38], [15, -45], [0, -25], [-20, -12], [-45, -14]] },
    { name: "Alpiden-Himalaya-Gürtel", type: "Kollisionszone (Faltengebirge)", color: "#991B1B", coords: [[36, -5], [46, 10], [40, 25], [38, 42], [32, 55], [35, 75], [28, 88], [22, 96], [5, 96]] },
    { name: "Ostafrikanischer Grabenbruch", type: "Rift Valley (Kontinent bricht auseinander)", color: "#D97706", coords: [[14, 41], [6, 38], [-2, 36], [-10, 34], [-18, 35]] }
  ];

  var TOPO_FEATURES = [
    { name: "Alpen", kind: "Gebirge", lat: 46.5, lon: 10.0, info: "Höchstes Faltengebirge Mitteleuropas (Mont Blanc 4.808 m)." },
    { name: "Himalaya", kind: "Gebirge", lat: 28.0, lon: 86.9, info: "Höchstes Gebirge der Erde (Mount Everest 8.849 m)." },
    { name: "Anden", kind: "Gebirge", lat: -18.0, lon: -69.5, info: "Längste Gebirgskette der Erde entlang Südamerikas Westküste." },
    { name: "Rocky Mountains", kind: "Gebirge", lat: 44.0, lon: -110.0, info: "Großes Faltengebirge im Westen Nordamerikas." },
    { name: "Ural", kind: "Gebirge", lat: 60.0, lon: 60.0, info: "Natürliche Grenze zwischen Europa und Asien." },
    { name: "Sahara", kind: "Wüste", lat: 23.0, lon: 12.0, info: "Größte Trockenwüste der Erde (ca. 9 Mio. km²)." },
    { name: "Amazonasbecken", kind: "Fluss/Tiefland", lat: -3.5, lon: -62.0, info: "Größtes tropisches Regenwald- und Flusssystem der Erde." },
    { name: "Nil", kind: "Fluss", lat: 24.0, lon: 32.9, info: "Einer der längsten Flüsse der Erde (ca. 6.650 km)." }
  ];

  var CURRENTS_DATA = [
    { name: "Golfstrom (warm)", warm: true, coords: [[25, -80], [32, -77], [38, -68], [43, -52], [48, -32], [53, -18], [59, -6], [65, 5], [70, 18]] },
    { name: "Humboldtstrom (kalt)", warm: false, coords: [[-45, -76], [-35, -74], [-24, -73], [-15, -77], [-6, -82], [-2, -88]] },
    { name: "Kuroshio (warm)", warm: true, coords: [[18, 123], [24, 126], [30, 132], [35, 141], [38, 152], [40, 165]] },
    { name: "Benguelastrom (kalt)", warm: false, coords: [[-34, 17], [-26, 13], [-18, 11], [-10, 10], [-4, 6]] }
  ];

  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371;
    var toRad = function (d) { return d * Math.PI / 180; };
    var dLat = toRad(lat2 - lat1);
    var dLon = toRad(lon2 - lon1);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function directionHint(fromLat, fromLon, toLat, toLon) {
    var ns = toLat - fromLat > 1.2 ? "nördlicher" : (toLat - fromLat < -1.2 ? "südlicher" : "");
    var ew = toLon - fromLon > 1.2 ? "östlicher" : (toLon - fromLon < -1.2 ? "westlicher" : "");
    if (ns && ew) return "Tipp: Suche weiter " + ns.replace("er", "") + ew + ".";
    if (ns) return "Tipp: Suche weiter " + ns + ".";
    if (ew) return "Tipp: Suche weiter " + ew + ".";
    return "Du bist schon sehr nah dran!";
  }

  function createResourceIcon(L, cat) {
    var styles = {
      oil: { color: "#FFFFFF", bg: "#1E293B", shape: "💧", text: "Öl" },
      coal: { color: "#FFFFFF", bg: "#57534E", shape: "■", text: "C" },
      ore: { color: "#FFFFFF", bg: "#B45309", shape: "◆", text: "Erz" },
      tech: { color: "#FFFFFF", bg: "#0F766E", shape: "⬢", text: "Li" }
    };
    var s = styles[cat] || styles.ore;
    return L.divIcon({
      className: "atlas-res-icon",
      html: '<div style="padding:1px 5px;min-width:22px;height:20px;display:inline-flex;align-items:center;justify-content:center;background:' + s.bg + ';border:1.5px solid #FFFFFF;border-radius:4px;color:' + s.color + ';font-size:10px;font-weight:700;letter-spacing:0.01em;box-shadow:0 1px 3px rgba(0,0,0,0.3);">' + s.text + '</div>',
      iconSize: [24, 20],
      iconAnchor: [12, 10]
    });
  }

  function createTopoIcon(L, kind, name) {
    var bg = kind === "Gebirge" ? "#FEF3C7" : (kind === "Wüste" ? "#FFEDD5" : "#E0F2FE");
    var border = kind === "Gebirge" ? "#92400E" : (kind === "Wüste" ? "#C2410C" : "#0369A1");
    var color = border;
    return L.divIcon({
      className: "atlas-topo-icon",
      html: '<div style="padding:1px 6px;background:' + bg + ';border:1px solid ' + border + ';border-radius:10px;color:' + color + ';font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,0.18);">' + name + '</div>',
      iconSize: [null, 18],
      iconAnchor: [24, 9]
    });
  }

  function renderAtlas(block, blockKey, ctx) {
    var wrapper = document.createElement("div");
    wrapper.className = "interactive-card";

    var header = document.createElement("div");
    header.className = "interactive-card-header";
    var titleEl = document.createElement("span");
    titleEl.className = "interactive-card-title";
    titleEl.textContent = block.title || "Digitaler Schulatlas";
    var badge = document.createElement("span");
    badge.className = "interactive-card-badge";
    badge.textContent = "Atlas";
    header.append(titleEl, badge);
    wrapper.appendChild(header);

    var body = document.createElement("div");
    body.className = "interactive-card-body";

    var mode = block.mode || "explore";
    if (block.prompt) {
      var promptEl = document.createElement("p");
      promptEl.className = "interactive-prompt";
      promptEl.textContent = block.prompt;
      body.appendChild(promptEl);
    }

    if (typeof window.L === "undefined") {
      var err = document.createElement("p");
      err.className = "feedback-text is-wrong";
      err.textContent = "Leaflet-Kartenbibliothek konnte nicht geladen werden.";
      body.appendChild(err);
      wrapper.appendChild(body);
      return wrapper;
    }

    var L = window.L;

    // Top toolbar: Base map selector + tools
    var topBar = document.createElement("div");
    topBar.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.55rem;";

    var baseGroup = document.createElement("div");
    baseGroup.style.cssText = "display:flex;flex-wrap:wrap;gap:0.3rem;";
    var currentBaseKey = block.baseMap || (mode === "locate" ? "blank" : "physical");
    var baseButtons = {};

    Object.keys(BASE_MAPS).forEach(function (key) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sidebar-toggle";
      btn.style.cssText = "padding:0.25rem 0.6rem;font-size:0.78rem;";
      btn.textContent = BASE_MAPS[key].label;
      baseButtons[key] = btn;
      baseGroup.appendChild(btn);
    });

    var toolGroup = document.createElement("div");
    toolGroup.style.cssText = "display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;";

    var measureBtn = document.createElement("button");
    measureBtn.type = "button";
    measureBtn.className = "sidebar-toggle";
    measureBtn.style.cssText = "padding:0.25rem 0.6rem;font-size:0.78rem;";
    measureBtn.textContent = "📏 Entfernung messen";

    var resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "sidebar-toggle";
    resetBtn.style.cssText = "padding:0.25rem 0.6rem;font-size:0.78rem;";
    resetBtn.textContent = "↺ Ansicht";

    toolGroup.append(measureBtn, resetBtn);
    topBar.append(baseGroup, toolGroup);
    body.appendChild(topBar);

    // Thematic layer chips
    var layerBar = document.createElement("div");
    layerBar.style.cssText = "display:flex;flex-wrap:wrap;gap:0.4rem;align-items:center;margin-bottom:0.65rem;padding:0.45rem 0.65rem;background:#FAFAFA;border:1px solid #E5E5E5;border-radius:6px;";
    var layerLabel = document.createElement("span");
    layerLabel.style.cssText = "font-size:0.76rem;font-weight:600;color:#555555;margin-right:0.25rem;";
    layerLabel.textContent = "Atlas-Layer:";
    layerBar.appendChild(layerLabel);

    var defaultLayers = Array.isArray(block.defaultLayers) ? block.defaultLayers : ["resources"];
    var layerDefs = [
      { id: "resources", label: "Bodenschätze & Erze" },
      { id: "tectonics", label: "Plattentektonik & Vulkane" },
      { id: "climate", label: "Klimazonen" },
      { id: "currents", label: "Meeresströmungen" },
      { id: "topo", label: "Gebirge & Flüsse" }
    ];

    var layerCheckboxes = {};
    layerDefs.forEach(function (ld) {
      var lbl = document.createElement("label");
      lbl.style.cssText = "display:inline-flex;align-items:center;gap:0.3rem;font-size:0.78rem;color:#1E1E1E;cursor:pointer;padding:0.15rem 0.45rem;background:#FFFFFF;border:1px solid #E5E5E5;border-radius:4px;";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = defaultLayers.indexOf(ld.id) !== -1;
      cb.style.accentColor = "#2D4A3E";
      layerCheckboxes[ld.id] = cb;
      lbl.append(cb, document.createTextNode(ld.label));
      layerBar.appendChild(lbl);
    });
    body.appendChild(layerBar);

    // Map container
    var mapDiv = document.createElement("div");
    mapDiv.style.cssText = "width:100%;height:420px;border:1px solid #E5E5E5;border-radius:6px;background:#E6EEF2;z-index:1;";
    body.appendChild(mapDiv);

    // Status bar (live coordinates + measurement info)
    var statusBar = document.createElement("div");
    statusBar.style.cssText = "display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;margin-top:0.4rem;font-size:0.76rem;color:#666666;";
    var coordInfo = document.createElement("span");
    coordInfo.textContent = "Maus über Karte bewegen für Koordinaten";
    var measureInfo = document.createElement("span");
    measureInfo.style.fontWeight = "600";
    measureInfo.style.color = "#2D4A3E";
    statusBar.append(coordInfo, measureInfo);
    body.appendChild(statusBar);

    // Dynamic legend
    var legendBox = document.createElement("div");
    legendBox.style.cssText = "margin-top:0.55rem;padding:0.5rem 0.7rem;background:#FAFAFA;border:1px solid #E5E5E5;border-radius:6px;font-size:0.76rem;color:#444444;display:flex;flex-wrap:wrap;gap:0.75rem;";
    body.appendChild(legendBox);

    // Initialize Leaflet map after mount
    var startLat = typeof block.startLat === "number" ? block.startLat : 25;
    var startLon = typeof block.startLon === "number" ? block.startLon : 12;
    var startZoom = typeof block.startZoom === "number" ? block.startZoom : 2;

    var map = L.map(mapDiv, {
      center: [startLat, startLon],
      zoom: startZoom,
      minZoom: 2,
      maxZoom: 16,
      worldCopyJump: true
    });

    // Ensure proper sizing once DOM settles
    setTimeout(function () { map.invalidateSize(); }, 180);

    var activeTileLayer = null;
    function setBaseMap(key) {
      if (!BASE_MAPS[key]) key = "physical";
      currentBaseKey = key;
      if (activeTileLayer) map.removeLayer(activeTileLayer);
      activeTileLayer = L.tileLayer(BASE_MAPS[key].url, {
        attribution: BASE_MAPS[key].attr,
        maxZoom: BASE_MAPS[key].maxZoom
      }).addTo(map);
      Object.keys(baseButtons).forEach(function (k) {
        baseButtons[k].style.background = k === key ? "#2D4A3E" : "";
        baseButtons[k].style.color = k === key ? "#FFFFFF" : "";
        baseButtons[k].style.borderColor = k === key ? "#2D4A3E" : "";
      });
    }
    Object.keys(baseButtons).forEach(function (key) {
      baseButtons[key].addEventListener("click", function () { setBaseMap(key); });
    });
    setBaseMap(currentBaseKey);

    resetBtn.addEventListener("click", function () {
      map.setView([startLat, startLon], startZoom);
    });

    // Build thematic Leaflet LayerGroups
    var groups = {};

    // 1. Resources
    var resGroup = L.layerGroup();
    RESOURCES_DATA.forEach(function (r) {
      L.marker([r.lat, r.lon], { icon: createResourceIcon(L, r.cat) })
        .bindPopup("<strong>" + r.name + "</strong><br><em>" + r.type + "</em><br>" + r.info)
        .addTo(resGroup);
    });
    groups.resources = resGroup;

    // 2. Tectonics
    var tecGroup = L.layerGroup();
    TECTONIC_LINES.forEach(function (line) {
      L.polyline(line.coords, { color: line.color, weight: 3, dashArray: "6 5", opacity: 0.85 })
        .bindPopup("<strong>" + line.name + "</strong><br>" + line.type)
        .addTo(tecGroup);
    });
    groups.tectonics = tecGroup;

    // 3. Climate zones (clear latitude bands + labels)
    var cliGroup = L.layerGroup();
    var zones = [
      { name: "Polare Zone", lat: 74, bounds: [[66.5, -180], [85, 180]], color: "#3B82F6", op: 0.14 },
      { name: "Gemäßigte Zone", lat: 52, bounds: [[40, -180], [66.5, 180]], color: "#22C55E", op: 0.12 },
      { name: "Subtropen", lat: 31, bounds: [[23.5, -180], [40, 180]], color: "#F59E0B", op: 0.16 },
      { name: "Tropen (Äquator)", lat: 0, bounds: [[-23.5, -180], [23.5, 180]], color: "#EF4444", op: 0.13 },
      { name: "Subtropen", lat: -31, bounds: [[-40, -180], [-23.5, 180]], color: "#F59E0B", op: 0.16 },
      { name: "Gemäßigte Zone", lat: -52, bounds: [[-66.5, -180], [-40, 180]], color: "#22C55E", op: 0.12 },
      { name: "Polare Zone", lat: -74, bounds: [[-85, -180], [-66.5, 180]], color: "#3B82F6", op: 0.14 }
    ];
    zones.forEach(function (z) {
      L.rectangle(z.bounds, { color: z.color, weight: 1, dashArray: "4 4", fillColor: z.color, fillOpacity: z.op, interactive: false }).addTo(cliGroup);
      L.marker([z.lat, -155], {
        interactive: false,
        icon: L.divIcon({
          className: "atlas-zone-lbl",
          html: '<div style="padding:1px 6px;background:rgba(255,255,255,0.88);border-left:3px solid ' + z.color + ';border-radius:3px;font-size:10px;font-weight:700;color:#1E1E1E;white-space:nowrap;">' + z.name + '</div>',
          iconSize: [null, 16]
        })
      }).addTo(cliGroup);
    });
    // Equator line
    L.polyline([[0, -180], [0, 180]], { color: "#DC2626", weight: 1.5, opacity: 0.65, interactive: false }).addTo(cliGroup);
    groups.climate = cliGroup;

    // 4. Ocean currents
    var curGroup = L.layerGroup();
    CURRENTS_DATA.forEach(function (c) {
      L.polyline(c.coords, { color: c.warm ? "#DC2626" : "#2563EB", weight: 3.5, opacity: 0.85 })
        .bindPopup("<strong>" + c.name + "</strong>")
        .addTo(curGroup);
    });
    groups.currents = curGroup;

    // 5. Topography
    var topoGroup = L.layerGroup();
    TOPO_FEATURES.forEach(function (t) {
      L.marker([t.lat, t.lon], { icon: createTopoIcon(L, t.kind, t.name) })
        .bindPopup("<strong>" + t.name + "</strong> (" + t.kind + ")<br>" + t.info)
        .addTo(topoGroup);
    });
    groups.topo = topoGroup;

    function syncLayers() {
      var legendItems = [];
      Object.keys(layerCheckboxes).forEach(function (id) {
        var on = layerCheckboxes[id].checked;
        if (on) {
          if (!map.hasLayer(groups[id])) groups[id].addTo(map);
        } else {
          if (map.hasLayer(groups[id])) map.removeLayer(groups[id]);
        }
      });
      if (layerCheckboxes.resources.checked) {
        legendItems.push(
          "<span style='padding:0 4px;background:#1E293B;color:#fff;border-radius:3px;font-weight:700;'>Öl</span> Erdöl/Gas",
          "<span style='padding:0 4px;background:#57534E;color:#fff;border-radius:3px;font-weight:700;'>C</span> Kohle",
          "<span style='padding:0 4px;background:#B45309;color:#fff;border-radius:3px;font-weight:700;'>Erz</span> Erze/Metalle",
          "<span style='padding:0 4px;background:#0F766E;color:#fff;border-radius:3px;font-weight:700;'>Li</span> Lithium/Seltene Erden"
        );
      }
      if (layerCheckboxes.tectonics.checked) {
        legendItems.push("<span style='color:#B91C1C'><b>---</b> Subduktion/Kollision</span>", "<span style='color:#D97706'><b>---</b> Grabenbruch/Rücken</span>");
      }
      if (layerCheckboxes.climate.checked) {
        legendItems.push("<span style='color:#DC2626'>■ Tropen</span>", "<span style='color:#D97706'>■ Subtropen</span>", "<span style='color:#16A34A'>■ Gemäßigt</span>", "<span style='color:#2563EB'>■ Polar</span>");
      }
      if (layerCheckboxes.currents.checked) {
        legendItems.push("<span style='color:#DC2626'><b>—</b> Warme Strömung</span>", "<span style='color:#2563EB'><b>—</b> Kalte Strömung</span>");
      }
      if (layerCheckboxes.topo.checked) {
        legendItems.push(
          "<span style='padding:0 5px;background:#FEF3C7;border:1px solid #92400E;color:#92400E;border-radius:8px;font-weight:700;'>Gebirge</span>",
          "<span style='padding:0 5px;background:#FFEDD5;border:1px solid #C2410C;color:#C2410C;border-radius:8px;font-weight:700;'>Wüste</span>",
          "<span style='padding:0 5px;background:#E0F2FE;border:1px solid #0369A1;color:#0369A1;border-radius:8px;font-weight:700;'>Fluss</span>"
        );
      }
      legendBox.innerHTML = legendItems.length ? "<strong>Legende:</strong> " + legendItems.join(" ") : "<em>Aktiviere oben einen Atlas-Layer, um thematische Daten einzublenden.</em>";
    }

    Object.keys(layerCheckboxes).forEach(function (id) {
      layerCheckboxes[id].addEventListener("change", syncLayers);
    });
    syncLayers();

    // Mouse coordinate tracking
    map.on("mousemove", function (e) {
      var lat = e.latlng.lat;
      var lon = e.latlng.lng;
      var ns = lat >= 0 ? "N" : "S";
      var ew = lon >= 0 ? "O" : "W";
      coordInfo.textContent = "Koordinaten: " + Math.abs(lat).toFixed(2) + "° " + ns + ", " + Math.abs(lon).toFixed(2) + "° " + ew;
    });

    // Measuring tool & task pin state
    var measuring = mode === "distance";
    var measurePts = [];
    var measureLayer = L.layerGroup().addTo(map);
    var measuredKm = null;

    var userPin = null;
    var userLatLng = null;

    function updateMeasureBtnStyle() {
      measureBtn.style.background = measuring ? "#2D4A3E" : "";
      measureBtn.style.color = measuring ? "#FFFFFF" : "";
      measureBtn.style.borderColor = measuring ? "#2D4A3E" : "";
    }
    updateMeasureBtnStyle();

    measureBtn.addEventListener("click", function () {
      measuring = !measuring;
      measurePts = [];
      measureLayer.clearLayers();
      measuredKm = null;
      measureInfo.textContent = measuring ? "Klicke 2 Punkte auf der Karte an …" : "";
      updateMeasureBtnStyle();
    });

    map.on("click", function (e) {
      if (measuring) {
        if (measurePts.length >= 2) {
          measurePts = [];
          measureLayer.clearLayers();
        }
        measurePts.push(e.latlng);
        L.circleMarker(e.latlng, { radius: 5, color: "#2D4A3E", fillColor: "#2D4A3E", fillOpacity: 1 }).addTo(measureLayer);
        if (measurePts.length === 2) {
          measuredKm = Math.round(haversineKm(measurePts[0].lat, measurePts[0].lng, measurePts[1].lat, measurePts[1].lng));
          L.polyline(measurePts, { color: "#2D4A3E", weight: 2.5, dashArray: "5 5" }).addTo(measureLayer);
          measureInfo.textContent = "Gemessene Luftlinie: " + measuredKm.toLocaleString("de-DE") + " km";
        } else {
          measureInfo.textContent = "Startpunkt gesetzt – klicke jetzt den Zielpunkt an …";
        }
        return;
      }

      if (mode === "locate") {
        userLatLng = e.latlng;
        if (userPin) map.removeLayer(userPin);
        userPin = L.circleMarker(e.latlng, { radius: 7, color: "#B91C1C", fillColor: "#DC2626", fillOpacity: 0.85, weight: 2 }).addTo(map);
      }
    });

    // Task controls (locate / distance / layer_quiz)
    if (mode !== "explore") {
      var taskBox = document.createElement("div");
      taskBox.style.cssText = "margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid #E5E5E5;";

      var quizInput = null;
      if (mode === "layer_quiz") {
        quizInput = document.createElement("input");
        quizInput.type = "text";
        quizInput.className = "form-input";
        quizInput.style.cssText = "width:100%;padding:0.5rem 0.65rem;border:1px solid #D5D5D5;border-radius:6px;font-size:0.9rem;margin-bottom:0.55rem;";
        quizInput.placeholder = "Deine Antwort anhand der Atlas-Layer eingeben …";
        taskBox.appendChild(quizInput);
      }

      var actionRow = document.createElement("div");
      actionRow.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:0.6rem;";
      var checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "btn-primary";
      checkBtn.textContent = "Aufgabe prüfen";

      var feedback = document.createElement("span");
      feedback.className = "feedback-text";
      actionRow.append(checkBtn, feedback);
      taskBox.appendChild(actionRow);
      body.appendChild(taskBox);

      checkBtn.addEventListener("click", function () {
        if (mode === "locate") {
          if (!userLatLng) {
            feedback.textContent = "Klicke zuerst auf die Karte, um deine Markierung zu setzen.";
            feedback.className = "feedback-text is-wrong";
            return;
          }
          var tLat = Number(block.targetLat) || 0;
          var tLon = Number(block.targetLon) || 0;
          var tol = Number(block.toleranceKm) || 350;
          var dist = Math.round(haversineKm(userLatLng.lat, userLatLng.lng, tLat, tLon));
          if (dist <= tol) {
            var r1 = ctx && ctx.recordBlockScore ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
            feedback.textContent = "Perfekt getroffen! (Abweichung: " + dist + " km)" + (r1.delta > 0 ? " (+" + r1.delta + " Pkt.)" : "");
            feedback.className = "feedback-text is-correct";
            L.circleMarker([tLat, tLon], { radius: 8, color: "#15803D", fillColor: "#22C55E", fillOpacity: 0.45 }).addTo(map);
          } else {
            feedback.textContent = "Noch ca. " + dist.toLocaleString("de-DE") + " km entfernt. " + directionHint(userLatLng.lat, userLatLng.lng, tLat, tLon);
            feedback.className = "feedback-text is-wrong";
          }
        } else if (mode === "distance") {
          if (measuredKm === null) {
            feedback.textContent = "Miss zuerst mit dem Lineal zwei Punkte auf der Karte.";
            feedback.className = "feedback-text is-wrong";
            return;
          }
          var targetKm = Number(block.targetDistanceKm) || 1000;
          var tolKm = Number(block.toleranceKm) || 150;
          var diff = Math.abs(measuredKm - targetKm);
          if (diff <= tolKm) {
            var r2 = ctx && ctx.recordBlockScore ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
            feedback.textContent = "Sehr gut gemessen! (" + measuredKm.toLocaleString("de-DE") + " km, Ziel: ca. " + targetKm.toLocaleString("de-DE") + " km)" + (r2.delta > 0 ? " (+" + r2.delta + " Pkt.)" : "");
            feedback.className = "feedback-text is-correct";
          } else {
            feedback.textContent = "Gemessen: " + measuredKm.toLocaleString("de-DE") + " km – das weicht noch zu stark ab. Versuche es genauer!";
            feedback.className = "feedback-text is-wrong";
          }
        } else if (mode === "layer_quiz") {
          var ans = (quizInput.value || "").trim().toLowerCase();
          if (!ans) {
            feedback.textContent = "Bitte gib zuerst eine Antwort ein.";
            feedback.className = "feedback-text is-wrong";
            return;
          }
          var keywords = (block.expectedKeywords || "").split(",").map(function (k) { return k.trim().toLowerCase(); }).filter(Boolean);
          var hit = keywords.some(function (k) { return ans.indexOf(k) !== -1; });
          if (hit) {
            var r3 = ctx && ctx.recordBlockScore ? ctx.recordBlockScore(blockKey, 2, 2) : { delta: 0 };
            feedback.textContent = "Richtig ausgewertet!" + (r3.delta > 0 ? " (+" + r3.delta + " Pkt.)" : "");
            feedback.className = "feedback-text is-correct";
          } else {
            feedback.textContent = "Noch nicht ganz – schalte die passenden Atlas-Layer oben ein und klicke auf die Symbole!";
            feedback.className = "feedback-text is-wrong";
          }
        }
      });
    }

    wrapper.appendChild(body);
    return wrapper;
  }

  var ATLAS_PRESETS = [
    {
      name: "Freier Weltatlas",
      data: {
        title: "Digitaler Weltatlas (Bodenschätze & Plattentektonik)",
        prompt: "Erkunde die Erde: Schalte oben die verschiedenen Atlas-Layer (Erze, Plattentektonik, Klimazonen, Meeresströmungen) ein und klicke auf Symbole für Details.",
        mode: "explore",
        baseMap: "physical",
        defaultLayers: ["resources", "tectonics"],
        startLat: 22,
        startLon: 15,
        startZoom: 2
      }
    },
    {
      name: "Topographie: Himalaya",
      data: {
        title: "Topographie-Test: Gebirge finden",
        prompt: "Klicke auf der stummen Karte möglichst genau auf den Himalaya und prüfe deine Markierung.",
        mode: "locate",
        baseMap: "blank",
        defaultLayers: [],
        startLat: 30,
        startLon: 65,
        startZoom: 3,
        targetLat: 28.0,
        targetLon: 86.9,
        toleranceKm: 450
      }
    },
    {
      name: "Rohstoffe: Lithium-Analyse",
      data: {
        title: "Atlas-Analyse: Weltweite Rohstoffe",
        prompt: "Aktiviere den Layer 'Bodenschätze & Erze'. In welchem Gebirge bzw. in welcher Region liegt das weltweit größte Lithium-Dreieck?",
        mode: "layer_quiz",
        baseMap: "physical",
        defaultLayers: ["resources"],
        startLat: -15,
        startLon: -60,
        startZoom: 3,
        expectedKeywords: "anden, chile, bolivien, argentinien, südamerika, atacama, lithium-dreieck"
      }
    },
    {
      name: "Entfernung: Berlin – Rom",
      data: {
        title: "Maßstab & Entfernung messen",
        prompt: "Nutze das Entfernungs-Lineal und miss die Luftlinie zwischen Berlin und Rom.",
        mode: "distance",
        baseMap: "topo",
        defaultLayers: [],
        startLat: 47,
        startLon: 12,
        startZoom: 5,
        targetDistanceKm: 1185,
        toleranceKm: 160
      }
    }
  ];

  window.KompendiumBlocks.geo_atlas = {
    label: "Geographie: Digitaler Schulatlas",
    isExercise: true,
    defaultBlock: function () {
      return Object.assign({ type: "geo_atlas" }, ATLAS_PRESETS[0].data);
    },
    renderEditor: function (card, block, helpers) {
      var presetRow = document.createElement("div");
      presetRow.className = "wp-doc-meta";
      presetRow.style.marginBottom = "0.65rem";
      ATLAS_PRESETS.forEach(function (p) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "inserter-btn";
        btn.textContent = p.name;
        btn.addEventListener("click", function () {
          Object.assign(block, p.data);
          helpers.renderBlocks();
          helpers.scheduleAutoSave();
        });
        presetRow.appendChild(btn);
      });
      card.appendChild(presetRow);

      card.appendChild(helpers.createInputField("Titel", block.title || "", function (v) { block.title = v; }));
      card.appendChild(helpers.createTextareaField("Aufgabenstellung / Arbeitsauftrag", block.prompt || "", function (v) { block.prompt = v; }, 2));

      var mWrap = document.createElement("div");
      mWrap.className = "form-field";
      var mLbl = document.createElement("label");
      mLbl.textContent = "Aufgaben-Modus";
      var mSel = document.createElement("select");
      mSel.innerHTML =
        '<option value="explore">Freies Erkunden (Atlas-Modus)</option>' +
        '<option value="locate">Topographie-Test (Ort auf Karte anklicken)</option>' +
        '<option value="distance">Entfernung messen (Lineal-Aufgabe)</option>' +
        '<option value="layer_quiz">Thematische Atlas-Analyse (Schlüsselwort-Prüfung)</option>';
      mSel.value = block.mode || "explore";
      mSel.addEventListener("change", function () {
        block.mode = mSel.value;
        helpers.renderBlocks();
        helpers.scheduleAutoSave();
      });
      mWrap.append(mLbl, mSel);
      card.appendChild(mWrap);

      var bWrap = document.createElement("div");
      bWrap.className = "form-field";
      var bLbl = document.createElement("label");
      bLbl.textContent = "Standard-Basiskarte";
      var bSel = document.createElement("select");
      bSel.innerHTML =
        '<option value="physical">Physisch (Relief / Höhenschichten)</option>' +
        '<option value="topo">Topographisch (OpenTopoMap)</option>' +
        '<option value="satellite">Satellitenbild</option>' +
        '<option value="blank">Stumme Karte (ohne Ortsnamen)</option>';
      bSel.value = block.baseMap || "physical";
      bSel.addEventListener("change", function () {
        block.baseMap = bSel.value;
        helpers.scheduleAutoSave();
      });
      bWrap.append(bLbl, bSel);
      card.appendChild(bWrap);

      if (block.mode === "locate") {
        card.appendChild(helpers.createInputField("Ziel-Breitengrad (Lat, z. B. 28.0)", String(block.targetLat != null ? block.targetLat : 28.0), function (v) { block.targetLat = parseFloat(v) || 0; }));
        card.appendChild(helpers.createInputField("Ziel-Längengrad (Lon, z. B. 86.9)", String(block.targetLon != null ? block.targetLon : 86.9), function (v) { block.targetLon = parseFloat(v) || 0; }));
        card.appendChild(helpers.createInputField("Toleranz in km (z. B. 350)", String(block.toleranceKm != null ? block.toleranceKm : 350), function (v) { block.toleranceKm = parseInt(v, 10) || 350; }));
      } else if (block.mode === "distance") {
        card.appendChild(helpers.createInputField("Ziel-Entfernung in km (z. B. 1185)", String(block.targetDistanceKm != null ? block.targetDistanceKm : 1185), function (v) { block.targetDistanceKm = parseInt(v, 10) || 1000; }));
        card.appendChild(helpers.createInputField("Toleranz in km (z. B. 150)", String(block.toleranceKm != null ? block.toleranceKm : 150), function (v) { block.toleranceKm = parseInt(v, 10) || 150; }));
      } else if (block.mode === "layer_quiz") {
        card.appendChild(helpers.createInputField("Erwartete Schlüsselwörter (kommagetrennt)", block.expectedKeywords || "", function (v) { block.expectedKeywords = v; }));
      }
    },
    renderPlayer: renderAtlas
  };
})();

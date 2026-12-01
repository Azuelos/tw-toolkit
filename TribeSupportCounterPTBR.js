// ===========================================================================
// 🛡️ Contador de Defesa & Apoios da Tribo (Aristocracia) — TW Toolkit
// Versão: 1.0.0 (Inspirado no SupportCounter.js + Overwatch Aristocracia)
// Desenvolvido por: Azuelos (@jhonatanazuelosoficial)
//
// Execução via Barra de Acesso Rápido do Tribal Wars (jQuery):
// javascript:$.getScript("https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/TribeSupportCounterPTBR.js");void(0);
//
// Execução via Barra de Acesso Rápido (100% à prova de CSP):
// javascript:(function(){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/TribeSupportCounterPTBR.js?_='+Date.now();document.head.appendChild(s);})();void(0);
// ===========================================================================

(function (globalScope) {
  "use strict";

  const SCRIPT_NAME = "Contador de Defesa & Apoios da Tribo (Aristocracia)";
  const SCRIPT_VERSION = "v1.0.0";
  const AUTHOR = "Azuelos — TW Toolkit";
  const REQUEST_PAUSE_MS = 250;
  const FULL_DEF_POP = 20000;

  const DEFAULT_UNITS = [
    "spear",
    "sword",
    "axe",
    "archer",
    "spy",
    "light",
    "marcher",
    "heavy",
    "ram",
    "catapult",
    "knight",
    "snob",
    "militia",
  ];

  const DEFENSE_UNITS = new Set([
    "spear",
    "sword",
    "archer",
    "spy",
    "heavy",
    "catapult",
    "knight",
    "militia",
  ]);

  const UNIT_META = {
    spear: { name: "Lanceiro", short: "L", pop: 1 },
    sword: { name: "Espadachim", short: "E", pop: 1 },
    axe: { name: "Bárbaro", short: "B", pop: 1 },
    archer: { name: "Arqueiro", short: "A", pop: 1 },
    spy: { name: "Explorador", short: "X", pop: 2 },
    light: { name: "Cavalaria Leve", short: "CL", pop: 4 },
    marcher: { name: "Arqueiro a Cavalo", short: "CA", pop: 5 },
    heavy: { name: "Cavalaria Pesada", short: "CP", pop: 6 },
    ram: { name: "Aríete", short: "Ar", pop: 5 },
    catapult: { name: "Catapulta", short: "Cat", pop: 8 },
    knight: { name: "Paladino", short: "Pal", pop: 10 },
    snob: { name: "Nobre", short: "Nob", pop: 100 },
    militia: { name: "Milícia", short: "Mil", pop: 0 },
  };

  // =========================================================================
  // Pure helpers (also exported for Node.js unit testing)
  // =========================================================================

  function decodeHtmlEntities(text) {
    return String(text || "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#(\d+);/g, function (_, n) {
        return String.fromCharCode(Number(n));
      })
      .replace(/\s+/g, " ")
      .trim();
  }

  function stripTags(html) {
    return decodeHtmlEntities(String(html || "").replace(/<[^>]+>/g, " "));
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseCount(raw) {
    const clean = String(raw == null ? "" : raw).replace(/[^0-9]/g, "");
    const n = parseInt(clean, 10);
    return Number.isFinite(n) ? n : 0;
  }

  function fmtNum(n) {
    const v = Number(n) || 0;
    return v.toLocaleString("pt-BR");
  }

  function fmtFulls(pop) {
    const v = (Number(pop) || 0) / FULL_DEF_POP;
    return v.toFixed(1).replace(".", ",");
  }

  function getUnitPop(unit) {
    return UNIT_META[unit] ? UNIT_META[unit].pop : 1;
  }

  function getUnitName(unit) {
    return UNIT_META[unit]
      ? UNIT_META[unit].name
      : unit.charAt(0).toUpperCase() + unit.slice(1);
  }

  function getUnitShort(unit) {
    return UNIT_META[unit] ? UNIT_META[unit].short : unit;
  }

  function isDefenseUnit(unit) {
    return DEFENSE_UNITS.has(unit);
  }

  function kOf(coord) {
    const m = String(coord || "").match(/^(\d{1,3})\|(\d{1,3})$/);
    if (!m) return "";
    return "K" + Math.floor(Number(m[2]) / 100) + Math.floor(Number(m[1]) / 100);
  }

  function cleanMemberName(name) {
    return (
      String(name || "")
        .replace(
          /\s*\((?:sem permiss[aã]o|no permission|keine berechtigung|brak uprawnie[nń])\)\s*$/i,
          ""
        )
        .replace(/\(\d{1,3}\|\d{1,3}\).*$/, "")
        .trim() || "Jogador"
    );
  }

  function hasNoPermissionLabel(text) {
    return /\((?:sem permiss[aã]o|no permission|keine berechtigung|brak uprawnie[nń])\)/i.test(
      String(text || "")
    );
  }

  function normName(name) {
    return cleanMemberName(name).toLowerCase().replace(/\s+/g, " ");
  }

  function createEmptyUnitMap(units) {
    const map = {};
    (units || []).forEach(function (u) {
      map[u] = 0;
    });
    return map;
  }

  function addUnitMaps(a, b, units) {
    const out = {};
    (units || []).forEach(function (u) {
      out[u] = (Number(a && a[u]) || 0) + (Number(b && b[u]) || 0);
    });
    return out;
  }

  function subtractUnitMaps(a, b, units) {
    const out = {};
    (units || []).forEach(function (u) {
      out[u] = Math.max(0, (Number(a && a[u]) || 0) - (Number(b && b[u]) || 0));
    });
    return out;
  }

  function sumUnits(map, units, defenseOnly) {
    let count = 0;
    let pop = 0;
    (units || []).forEach(function (u) {
      if (defenseOnly && !isDefenseUnit(u)) return;
      const n = Number(map && map[u]) || 0;
      if (n <= 0) return;
      count += n;
      pop += n * getUnitPop(u);
    });
    return { count: count, pop: pop };
  }

  function hasAnyUnits(map, units, defenseOnly) {
    return sumUnits(map, units, defenseOnly).count > 0;
  }

  function extractCoordFromHtml(cellHtml) {
    const html = String(cellHtml || "");
    const text = stripTags(html);
    const paren = text.match(/\((\d{1,3}\|\d{1,3})\)/);
    if (paren) return paren[1];
    const dataCoord = html.match(/data-coord=["'](\d{1,3}\|\d{1,3})["']/i);
    if (dataCoord) return dataCoord[1];
    const query = html.match(/[?&]x=(\d{1,3})[^"']*[?&]y=(\d{1,3})/);
    if (query) return query[1] + "|" + query[2];
    const all = text.match(/\d{1,3}\|\d{1,3}/g) || [];
    if (all.length > 1) return all[all.length - 1];
    return all[0] || "";
  }

  function extractVillageIdFromHtml(cellHtml) {
    const html = String(cellHtml || "");
    const m =
      html.match(/info_village[^"'>\s]*?(?:[?&]|&amp;)id=(\d+)/i) ||
      html.match(/village=(\d+)/i);
    return m ? m[1] : "";
  }

  function extractVillageHrefFromHtml(cellHtml) {
    const html = String(cellHtml || "");
    const m = html.match(/<a\b[^>]*href=["']([^"']*info_village[^"']*)["']/i);
    return m ? decodeHtmlEntities(m[1]) : "";
  }

  function extractVillageNameFromHtml(cellHtml, coord) {
    const html = String(cellHtml || "");
    const aMatch = html.match(
      /<a\b[^>]*info_village[^>]*>([\s\S]*?)<\/a>/i
    );
    const raw = aMatch ? stripTags(aMatch[1]) : stripTags(html);
    if (raw) return raw;
    return coord ? "Aldeia (" + coord + ")" : "Aldeia";
  }

  // HTML table parser using pure regex (identical reliability to twcollect.js + works in Node tests)
  function extractRankedTables(html) {
    const raw = String(html || "");
    const start = raw.search(/id=["']ally_content["']/i);
    const scope = start >= 0 ? raw.slice(start) : raw;
    const tables = [];
    const re = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
    let m;
    while ((m = re.exec(scope))) {
      tables.push(m[1]);
    }
    if (!tables.length) return [];
    return tables.slice().sort(function (a, b) {
      const score = function (t) {
        return (
          (t.match(/unit[_/][a-z]+/gi) || []).length * 3 +
          (t.match(/\d{1,3}\|\d{1,3}/g) || []).length * 2
        );
      };
      return score(b) - score(a);
    });
  }

  function parseTableRows(tableHtml) {
    const rows = [];
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let m;
    while ((m = trRe.exec(tableHtml))) {
      const cells = [];
      const tdRe = /<t[dh]\b([^>]*)>([\s\S]*?)<\/t[dh]>/gi;
      let c;
      while ((c = tdRe.exec(m[1]))) {
        const attrs = c[1] || "";
        const csMatch = attrs.match(/\bcolspan=["']?(\d+)["']?/i);
        const colspan = csMatch ? Math.max(1, parseInt(csMatch[1], 10) || 1) : 1;
        cells.push(c[2]);
        for (let pad = 1; pad < colspan; pad += 1) {
          cells.push("");
        }
      }
      if (cells.length) rows.push(cells);
    }
    return rows;
  }

  function parseHeaderUnits(headerRow) {
    const units = [];
    let firstUnitCol = -1;
    let hasAttCol = false;
    (headerRow || []).forEach(function (cell, idx) {
      const s = String(cell || "");
      if (/unit[_/]att\b|command\/attack/i.test(s)) {
        hasAttCol = true;
        return;
      }
      const hit =
        s.match(/unit_([a-z]+)\.(?:png|webp|gif)/i) ||
        s.match(/unit\/([a-z]+)\.(?:png|webp|gif)/i);
      if (hit && hit[1] && hit[1] !== "att" && hit[1] !== "unit") {
        const u = hit[1].toLowerCase();
        if (firstUnitCol < 0) firstUnitCol = idx;
        units.push(u);
      }
    });
    return { units: units, firstUnitCol: firstUnitCol, hasAttCol: hasAttCol };
  }

  function parseMemberOptions(html) {
    const raw = String(html || "");
    const block =
      raw.match(
        /<select[^>]*class=["'][^"']*input-nicer[^"']*["'][^>]*>([\s\S]*?)<\/select>/i
      ) || raw.match(/<select[^>]*name=["']player_id["'][^>]*>([\s\S]*?)<\/select>/i) ||
      raw.match(/<select[^>]*>([\s\S]*?)<\/select>/i);
    if (!block) return [];
    const out = [];
    const seen = new Set();
    const re = /<option\b([^>]*)>([\s\S]*?)<\/option>/gi;
    let m;
    while ((m = re.exec(block[1]))) {
      const attrs = m[1] || "";
      const valMatch = attrs.match(/value=["']([^"']*)["']/i);
      const id = valMatch ? valMatch[1].trim() : "";
      if (!/^\d+$/.test(id) || seen.has(id)) continue;
      seen.add(id);
      const rawLabel = decodeHtmlEntities(m[2]);
      const noPerm = hasNoPermissionLabel(rawLabel) || /\bdisabled\b/i.test(attrs);
      out.push({
        id: id,
        name: cleanMemberName(rawLabel),
        rawLabel: rawLabel,
        noPermission: noPerm,
      });
    }
    return out;
  }

  function parseSelectedOptionName(html) {
    const m = String(html || "").match(
      /<option\b[^>]*selected[^>]*>([\s\S]*?)<\/option>/i
    );
    return m ? cleanMemberName(decodeHtmlEntities(m[1])) : "";
  }

  function detectSubRowInfo(cells) {
    const arr = cells || [];
    for (let i = 0; i < Math.min(3, arr.length); i += 1) {
      const t = stripTags(arr[i] || "").toLowerCase();
      if (!t) continue;
      if (/forasteiros|de outros|apoio recebido|from others|fremden|foreign/.test(t)) {
        return { kind: "support", labelIdx: i };
      }
      if (/^(em suporte|em apoio|fora|supporting|outside|außerhalb|auswärts)/.test(t)) {
        return { kind: "away", labelIdx: i };
      }
      if (/^(a caminho|em viagem|em tr[aâ]nsito|unterwegs|on the way|en route|in transit)/.test(t)) {
        return { kind: "enroute", labelIdx: i };
      }
    }
    return { kind: "", labelIdx: -1 };
  }

  function detectSubRowKind(cells) {
    return detectSubRowInfo(cells).kind;
  }

  function isSubRow(cells) {
    return detectSubRowKind(cells) !== "";
  }

  function findHomeUnitStart(cells, headerStart) {
    const labelIdx = (cells || []).findIndex(function (c) {
      return /^(?:na aldeia|em casa|in village|in dorf|im dorf|pr[oó]prias|own)\s*:?$/i.test(
        stripTags(c)
      );
    });
    if (labelIdx >= 0) return labelIdx + 1;
    return headerStart >= 0 ? headerStart : 2;
  }

  function readUnitsFromCells(cells, units, startIdx) {
    const map = {};
    let hasHidden = false;
    units.forEach(function (u, j) {
      const raw = stripTags((cells && cells[startIdx + j]) || "");
      if (raw.indexOf("?") !== -1) {
        hasHidden = true;
        map[u] = 0;
      } else {
        map[u] = parseCount(raw);
      }
    });
    return { map: map, hasHidden: hasHidden };
  }

  /**
   * Parses `screen=ally&mode=members_troops` overview table (grand total of ALL owned troops per member).
   */
  function parseMembersTroopsOverview(html, fallbackUnits) {
    const options = parseMemberOptions(html);
    const byOptName = new Map();
    options.forEach(function (o) {
      byOptName.set(normName(o.name), o);
    });

    const roster = [];
    const seen = new Set();
    let detectedUnits = (fallbackUnits && fallbackUnits.length ? fallbackUnits : DEFAULT_UNITS).slice();

    const tables = extractRankedTables(html);
    for (let tIdx = 0; tIdx < tables.length; tIdx += 1) {
      const rows = parseTableRows(tables[tIdx]);
      if (rows.length < 2) continue;
      const headLower = rows[0].map(function (c) {
        return stripTags(c).toLowerCase();
      });
      const hasPlayerCol = headLower.some(function (h) {
        return /jogador|player|spieler|gracz/.test(h);
      });
      const hasVillageCol = headLower.some(function (h) {
        return /^(aldeia|village|dorf)\b/.test(h);
      });
      const headerInfo = parseHeaderUnits(rows[0]);
      if (!hasPlayerCol || hasVillageCol || !headerInfo.units.length || headerInfo.firstUnitCol < 0) {
        continue;
      }

      detectedUnits = headerInfo.units.slice();
      const nameCol = Math.max(
        0,
        headLower.findIndex(function (h) {
          return /jogador|player|spieler|gracz/.test(h);
        })
      );
      const pointsCol = headLower.findIndex(function (h) {
        return /pontos|points|punkte/.test(h);
      });

      for (let r = 1; r < rows.length; r += 1) {
        const row = rows[r];
        const nameHtml = row[nameCol] || "";
        const name = cleanMemberName(stripTags(nameHtml));
        if (!name || /^(total|soma|sum[aá]rio|gesamt)$/i.test(name)) continue;
        if (extractCoordFromHtml(nameHtml)) continue;
        const key = normName(name);
        if (!key || seen.has(key)) continue;

        const idMatch = String(nameHtml).match(
          /info_player[^"'>\s]*?(?:[?&]|&amp;)id=(\d+)/i
        );
        const opt = byOptName.get(key);
        const parsedUnits = readUnitsFromCells(
          row,
          headerInfo.units,
          headerInfo.firstUnitCol
        );

        seen.add(key);
        roster.push({
          id: (idMatch && idMatch[1]) || (opt && opt.id) || "",
          name: name,
          points: pointsCol >= 0 ? parseCount(stripTags(row[pointsCol])) : 0,
          owned: parsedUnits.hasHidden ? null : parsedUnits.map,
          shared: !parsedUnits.hasHidden,
        });
      }
      if (roster.length) break;
    }

    return { units: detectedUnits, members: options, roster: roster };
  }

  /**
   * Parses both `members_defense&player_id=<id>` and `members_troops&player_id=<id>` village tables.
   * Dynamically handles 1-row, 2-row (na aldeia + a caminho), and 3-row (+ forasteiros/em suporte) layouts.
   */
  function parseMemberVillageTable(html, fallbackName, fallbackUnits) {
    const tables = extractRankedTables(html);
    const playerName = parseSelectedOptionName(html) || cleanMemberName(fallbackName);
    const defaultUnits = (fallbackUnits && fallbackUnits.length ? fallbackUnits : DEFAULT_UNITS).slice();

    let targetTable = "";
    let headerInfo = null;
    for (let i = 0; i < tables.length; i += 1) {
      const candidateRows = parseTableRows(tables[i]);
      if (candidateRows.length < 2) continue;
      const hi = parseHeaderUnits(candidateRows[0]);
      if (hi.units.length > 0) {
        targetTable = tables[i];
        headerInfo = hi;
        break;
      }
    }

    if (!targetTable || !headerInfo) {
      return {
        playerName: playerName,
        units: defaultUnits,
        villages: [],
        hasIncomings: false,
        hasHidden: false,
        hasSubRows: false,
      };
    }

    const rows = parseTableRows(targetTable);
    const units = headerInfo.units.length ? headerInfo.units : defaultUnits;
    const body = rows.slice(1);
    const hasIncomings =
      headerInfo.hasAttCol || /unit[_/]att\b|unit_att\./i.test(targetTable);

    const villages = [];
    let anyHidden = false;
    let anySubRows = false;

    for (let i = 0; i < body.length; i += 1) {
      const homeRow = body[i];
      if (!homeRow || !homeRow.length || isSubRow(homeRow)) continue;

      const nameCell = homeRow[0] || "";
      const coord = extractCoordFromHtml(nameCell) || extractCoordFromHtml(homeRow[1] || "");
      if (!coord) continue;

      const villageId = extractVillageIdFromHtml(nameCell) || extractVillageIdFromHtml(homeRow[1] || "");
      const villageHref = extractVillageHrefFromHtml(nameCell);
      const villageName = extractVillageNameFromHtml(nameCell, coord);
      const startIdx = findHomeUnitStart(homeRow, headerInfo.firstUnitCol);
      const homeParsed = readUnitsFromCells(homeRow, units, startIdx);
      if (homeParsed.hasHidden) anyHidden = true;

      // Collect following sub-rows belonging to this village (e.g. "A caminho", "Forasteiros", "Em suporte")
      const extras = [];
      let nextIdx = i + 1;
      while (nextIdx < body.length) {
        const sub = body[nextIdx];
        const subCoord = extractCoordFromHtml(sub[0] || "") || extractCoordFromHtml(sub[1] || "");
        const kind = detectSubRowKind(sub);
        if (subCoord && !kind) break;
        if (kind || (!subCoord && sub.length >= units.length)) {
          extras.push({ kind: kind || "enroute", cells: sub });
          anySubRows = true;
          nextIdx += 1;
          continue;
        }
        break;
      }

      let enrouteMap = createEmptyUnitMap(units);
      let explicitAwayMap = null;
      let explicitSupportMap = null;

      extras.forEach(function (ex) {
        const subInfo = detectSubRowInfo(ex.cells);
        const subStart =
          subInfo.labelIdx >= 0
            ? subInfo.labelIdx + 1
            : ex.cells.length > units.length
            ? 1
            : 0;
        const parsedSub = readUnitsFromCells(ex.cells, units, subStart);
        if (ex.kind === "support") {
          explicitSupportMap = explicitSupportMap
            ? addUnitMaps(explicitSupportMap, parsedSub.map, units)
            : parsedSub.map;
        } else if (ex.kind === "away") {
          explicitAwayMap = explicitAwayMap
            ? addUnitMaps(explicitAwayMap, parsedSub.map, units)
            : parsedSub.map;
        } else {
          enrouteMap = addUnitMaps(enrouteMap, parsedSub.map, units);
        }
      });

      const lastCell = homeRow[homeRow.length - 1] || "";
      const attacks = hasIncomings && homeRow.length > startIdx + units.length
        ? parseCount(stripTags(lastCell))
        : 0;

      villages.push({
        coord: coord,
        continent: kOf(coord),
        villageId: villageId,
        villageHref: villageHref,
        villageName: villageName,
        unitsPrimary: homeParsed.map,
        unitsEnroute: enrouteMap,
        unitsExplicitAway: explicitAwayMap,
        unitsExplicitSupport: explicitSupportMap,
        attacks: attacks,
        hidden: homeParsed.hasHidden,
      });

      i = nextIdx - 1;
    }

    return {
      playerName: playerName,
      units: units,
      villages: villages,
      hasIncomings: hasIncomings,
      hasHidden: anyHidden,
      hasSubRows: anySubRows,
    };
  }

  /**
   * Reconciles a member's defense data, optional per-village troops data, and account-wide owned troopBag.
   * Accurately computes per-village and per-player: inVillage, enroute, ownHome, away (fora), and received (blindagem).
   */
  function buildMemberAudit(params) {
    const units = params.units || DEFAULT_UNITS;
    const memberId = params.id || "";
    const memberName = cleanMemberName(params.name || "Jogador");
    const points = Number(params.points) || 0;
    const defenseData = params.defenseData || null;
    const troopsDetail = params.troopsDetail || null;
    const troopBag = params.troopBag || null; // Total owned across entire account (from members_troops overview)
    const sharedDefense = params.sharedDefense !== false;
    const sharedTroops = params.sharedTroops !== false;

    const defVillages = (defenseData && defenseData.villages) || [];
    const troopVillages = (troopsDetail && troopsDetail.villages) || [];
    const troopByCoord = new Map();
    troopVillages.forEach(function (tv) {
      troopByCoord.set(tv.coord, tv);
    });

    // Determine whether members_troops&player_id rows represent "ownHome" or "villageOwnedTotal"
    // Compare sum of troopsDetail.unitsPrimary vs account-level troopBag
    let troopsDetailMode = "none";
    if (troopVillages.length > 0) {
      if (troopsDetail.hasSubRows) {
        troopsDetailMode = "split_rows"; // Row 1 = ownHome, sub-rows = away/enroute
      } else if (troopBag) {
        let sumPrimary = 0;
        let sumBag = 0;
        units.forEach(function (u) {
          sumBag += Number(troopBag[u]) || 0;
          troopVillages.forEach(function (tv) {
            sumPrimary += Number(tv.unitsPrimary[u]) || 0;
          });
        });
        // If sum of single-row village troops closely matches account troopBag (>= 92%),
        // each row is total owned by that village (home + away); otherwise it is own-at-home only.
        troopsDetailMode =
          sumBag > 0 && sumPrimary >= sumBag * 0.92 ? "owned_total" : "own_home";
      } else {
        troopsDetailMode = "owned_total";
      }
    }

    const totalInVillage = createEmptyUnitMap(units);
    const totalEnroute = createEmptyUnitMap(units);
    const totalOwnHome = createEmptyUnitMap(units);
    const totalVillageAway = createEmptyUnitMap(units);
    const totalVillageReceived = createEmptyUnitMap(units);
    let totalAttacks = 0;

    // Collect union of coords (defense villages first, plus any only in troopsDetail)
    const coordOrder = [];
    const coordSet = new Set();
    defVillages.forEach(function (dv) {
      if (!coordSet.has(dv.coord)) {
        coordSet.add(dv.coord);
        coordOrder.push({ def: dv, tr: troopByCoord.get(dv.coord) || null });
      }
    });
    troopVillages.forEach(function (tv) {
      if (!coordSet.has(tv.coord)) {
        coordSet.add(tv.coord);
        coordOrder.push({ def: null, tr: tv });
      }
    });

    const villages = coordOrder.map(function (pair) {
      const dv = pair.def;
      const tv = pair.tr;
      const coord = (dv && dv.coord) || (tv && tv.coord) || "";
      const inVillage = dv ? dv.unitsPrimary : createEmptyUnitMap(units);
      const enroute = dv ? dv.unitsEnroute : createEmptyUnitMap(units);
      const attacks = dv ? Number(dv.attacks) || 0 : 0;

      let ownHome = null;
      let away = createEmptyUnitMap(units);
      let received = createEmptyUnitMap(units);
      let villageOwned = null;

      if (dv && dv.unitsExplicitSupport) {
        received = dv.unitsExplicitSupport;
        ownHome = subtractUnitMaps(inVillage, received, units);
      }

      if (dv && dv.unitsExplicitAway) {
        away = addUnitMaps(away, dv.unitsExplicitAway, units);
      }

      if (tv && !tv.hidden) {
        if (troopsDetailMode === "split_rows") {
          ownHome = tv.unitsPrimary;
          const tvAway = addUnitMaps(
            tv.unitsExplicitAway || createEmptyUnitMap(units),
            tv.unitsEnroute || createEmptyUnitMap(units),
            units
          );
          away = tvAway;
          villageOwned = addUnitMaps(ownHome, tvAway, units);
          if (dv && !dv.unitsExplicitSupport) {
            received = subtractUnitMaps(inVillage, ownHome, units);
          }
        } else if (troopsDetailMode === "own_home") {
          ownHome = tv.unitsPrimary;
          if (dv && !dv.unitsExplicitSupport) {
            received = subtractUnitMaps(inVillage, ownHome, units);
          }
        } else if (troopsDetailMode === "owned_total") {
          villageOwned = tv.unitsPrimary;
          if (dv) {
            // If village owns more than what's standing inside it, the difference is AWAY supporting/moving.
            // If village has more standing inside it than it owns, the excess is RECEIVED support (blindagem).
            away = subtractUnitMaps(villageOwned, inVillage, units);
            if (!dv.unitsExplicitSupport) {
              received = subtractUnitMaps(inVillage, villageOwned, units);
            }
            ownHome = {};
            units.forEach(function (u) {
              ownHome[u] = Math.min(inVillage[u] || 0, villageOwned[u] || 0);
            });
          } else {
            away = villageOwned;
            ownHome = createEmptyUnitMap(units);
          }
        }
      }

      units.forEach(function (u) {
        totalInVillage[u] += Number(inVillage[u]) || 0;
        totalEnroute[u] += Number(enroute[u]) || 0;
        if (ownHome) totalOwnHome[u] += Number(ownHome[u]) || 0;
        totalVillageAway[u] += Number(away[u]) || 0;
        totalVillageReceived[u] += Number(received[u]) || 0;
      });
      totalAttacks += attacks;

      return {
        coord: coord,
        continent: (dv && dv.continent) || (tv && tv.continent) || kOf(coord),
        villageId: (dv && dv.villageId) || (tv && tv.villageId) || "",
        villageHref: (dv && dv.villageHref) || (tv && tv.villageHref) || "",
        villageName: (dv && dv.villageName) || (tv && tv.villageName) || coord,
        inVillage: inVillage,
        enroute: enroute,
        ownHome: ownHome,
        villageOwned: villageOwned,
        away: away,
        received: received,
        attacks: attacks,
      };
    });

    // Account-level outside & received reconciliation using members_troops overview (troopBag)
    const totalOwned = troopBag ? addUnitMaps(troopBag, createEmptyUnitMap(units), units) : null;
    const totalAwayAccount = createEmptyUnitMap(units);
    const totalReceivedAccount = createEmptyUnitMap(units);

    units.forEach(function (u) {
      const ownedU = totalOwned ? Number(totalOwned[u]) || 0 : 0;
      const inVilU = Number(totalInVillage[u]) || 0;
      const enrU = Number(totalEnroute[u]) || 0;
      const vAwayU = Number(totalVillageAway[u]) || 0;
      const vRecU = Number(totalVillageReceived[u]) || 0;

      if (troopsDetailMode === "split_rows") {
        totalAwayAccount[u] = Math.max(vAwayU, totalOwned ? Math.max(0, ownedU - (totalOwnHome[u] || 0)) : 0);
        totalReceivedAccount[u] = vRecU;
      } else if (troopsDetailMode === "own_home" && totalOwned) {
        totalAwayAccount[u] = Math.max(0, ownedU - (totalOwnHome[u] || 0));
        totalReceivedAccount[u] = vRecU;
      } else if (troopsDetailMode === "owned_total") {
        const netAway = totalOwned ? Math.max(0, ownedU - inVilU - enrU) : 0;
        totalAwayAccount[u] = Math.max(vAwayU, netAway);
        const netRec = totalOwned ? Math.max(0, inVilU - ownedU) : 0;
        totalReceivedAccount[u] = Math.max(vRecU, netRec);
      } else if (totalOwned) {
        // Fast mode (no per-village members_troops fetch): Raio-X exact formula
        totalAwayAccount[u] = Math.max(0, ownedU - inVilU - enrU);
        totalReceivedAccount[u] = Math.max(0, inVilU - ownedU);
      } else {
        totalAwayAccount[u] = vAwayU;
        totalReceivedAccount[u] = vRecU;
      }
    });

    return {
      id: memberId,
      name: memberName,
      points: points,
      villages: villages,
      villageCount: villages.length,
      sharedDefense: sharedDefense && !(defenseData && defenseData.hasHidden),
      sharedTroops: sharedTroops && Boolean(totalOwned || troopVillages.length),
      troopsDetailMode: troopsDetailMode,
      totals: {
        inVillage: totalInVillage,
        enroute: totalEnroute,
        owned: totalOwned,
        ownHome: troopsDetailMode !== "none" ? totalOwnHome : null,
        away: totalAwayAccount,
        villageAway: totalVillageAway,
        received: totalReceivedAccount,
        attacks: totalAttacks,
      },
    };
  }

  // Export pure parsing/calc API for automated tests in Node.js
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      DEFAULT_UNITS: DEFAULT_UNITS,
      DEFENSE_UNITS: DEFENSE_UNITS,
      UNIT_META: UNIT_META,
      getUnitPop: getUnitPop,
      getUnitName: getUnitName,
      getUnitShort: getUnitShort,
      isDefenseUnit: isDefenseUnit,
      kOf: kOf,
      cleanMemberName: cleanMemberName,
      hasNoPermissionLabel: hasNoPermissionLabel,
      parseMemberOptions: parseMemberOptions,
      parseMembersTroopsOverview: parseMembersTroopsOverview,
      parseMemberVillageTable: parseMemberVillageTable,
      buildMemberAudit: buildMemberAudit,
      sumUnits: sumUnits,
    };
    return;
  }

  // =========================================================================
  // Browser execution (Tribal Wars in-game)
  // =========================================================================

  const $ = globalScope.jQuery || globalScope.$;
  const game_data = globalScope.game_data;
  const UI = globalScope.UI || {
    InfoMessage: function (m) { console.log("[INFO]", m); },
    SuccessMessage: function (m) { console.log("[OK]", m); },
    ErrorMessage: function (m) { alert(m); },
  };

  if (typeof game_data === "undefined" || typeof $ === "undefined") {
    alert("Execute este script logado dentro do Tribal Wars.");
    return;
  }

  if ($("#tsc_result_box").length) {
    $("#tsc_result_box")[0].scrollIntoView({ behavior: "smooth", block: "start" });
    UI.InfoMessage("O Contador de Defesa & Apoios da Tribo já está aberto na tela.");
    return;
  }

  // Build base URL preserving sitter (?t=...) and village params
  const LINK_BASE =
    (game_data && game_data.link_base_pure) || "/game.php?screen=";

  function buildGameUrl(screenAndQuery) {
    return LINK_BASE + screenAndQuery;
  }

  function unitIconUrl(unit) {
    const base =
      (globalScope.image_base && String(globalScope.image_base)) || "graphic/";
    return base.replace(/\/?$/, "/") + "unit/unit_" + unit + ".png";
  }

  function toggleIconUrl(expanded) {
    const base =
      (globalScope.image_base && String(globalScope.image_base)) || "graphic/";
    return base.replace(/\/?$/, "/") + (expanded ? "minus.png" : "plus.png");
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  // App state
  const state = {
    busy: false,
    cancelled: false,
    tribeName: "",
    units: (game_data.units && game_data.units.length ? game_data.units : DEFAULT_UNITS).slice(),
    members: [],
    noPermissionMembers: [],
    scannedAt: null,
    deepMode: true, // Also fetch members_troops&player_id=<id> for village-level away/received breakdown
    defenseOnly: true, // Default: Defense units only (user requested defense troops)
    showEmptyVillages: false,
    sortBy: "inVillage", // inVillage | away | enroute | received | attacks | name
    searchQuery: "",
  };

  // =========================================================================
  // UI Rendering (SupportCounter.js parchment & expandable widgets style)
  // =========================================================================

  function renderUnitChips(unitMap, defenseOnly) {
    const activeUnits = state.units.filter(function (u) {
      return (!defenseOnly || isDefenseUnit(u)) && (Number(unitMap && unitMap[u]) || 0) > 0;
    });
    if (!activeUnits.length) {
      return '<span style="color:#777;font-style:italic;">Nenhuma tropa</span>';
    }
    return activeUnits
      .map(function (u) {
        const count = Number(unitMap[u]) || 0;
        return (
          '<span style="display:inline-flex;align-items:center;gap:3px;margin-right:10px;white-space:nowrap;" title="' +
          escapeHtml(getUnitName(u)) +
          '">' +
          '<img src="' +
          escapeHtml(unitIconUrl(u)) +
          '" alt="' +
          escapeHtml(getUnitShort(u)) +
          '" style="width:14px;height:14px;vertical-align:middle;">' +
          "<span>" +
          escapeHtml(getUnitName(u)) +
          ": <b>" +
          fmtNum(count) +
          "</b></span>" +
          "</span>"
        );
      })
      .join("");
  }

  function renderExpandableWidget(id, headingHtml, bodyHtml, expanded) {
    const isExp = Boolean(expanded);
    return (
      '<div id="' +
      escapeHtml(id) +
      '" class="vis moveable widget tsc-widget" style="margin:6px 4px;border:1px solid #c1a264;">' +
      '<h4 class="head with-button tsc-widget-head" style="padding:5px 8px 5px 12px;cursor:pointer;user-select:none;display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
      '<span style="flex:1;">' +
      headingHtml +
      "</span>" +
      '<img class="widget-button tsc-toggle-icon" src="' +
      escapeHtml(toggleIconUrl(isExp)) +
      '" alt="toggle" style="flex-shrink:0;">' +
      "</h4>" +
      '<div class="widget_content tsc-widget-body" style="display:' +
      (isExp ? "block" : "none") +
      ';padding:4px;">' +
      bodyHtml +
      "</div>" +
      "</div>"
    );
  }

  function villageLinkHref(v) {
    if (v.villageHref) return v.villageHref;
    if (v.villageId) return buildGameUrl("info_village&id=" + encodeURIComponent(v.villageId));
    const xy = String(v.coord || "").split("|");
    if (xy.length === 2) {
      return buildGameUrl("map#" + xy[0] + ";" + xy[1]);
    }
    return "#";
  }

  function renderVillageRows(v, defenseOnly, mode) {
    const inStat = sumUnits(v.inVillage, state.units, defenseOnly);
    const enrStat = sumUnits(v.enroute, state.units, defenseOnly);
    const awayStat = sumUnits(v.away, state.units, defenseOnly);
    const recStat = sumUnits(v.received, state.units, defenseOnly);

    const atkBadge =
      v.attacks > 0
        ? ' <span style="background:#b91c1c;color:#fff;padding:1px 6px;border-radius:3px;font-size:11px;font-weight:bold;margin-left:6px;">⚔️ ' +
          v.attacks +
          " ataque" +
          (v.attacks === 1 ? "" : "s") +
          "</span>"
        : "";

    const lines = [];
    if (mode === "away") {
      lines.push(
        '<div style="margin:2px 0;"><b style="color:#0369a1;">🚀 Fora / Apoiando:</b> ' +
          renderUnitChips(v.away, defenseOnly) +
          ' <b style="margin-left:6px;color:#0369a1;">(' +
          fmtNum(awayStat.pop) +
          " pop · ~" +
          fmtFulls(awayStat.pop) +
          " Full)</b></div>"
      );
      if (inStat.count > 0) {
        lines.push(
          '<div style="margin:2px 0;opacity:0.85;"><b>🏠 Ainda na aldeia:</b> ' +
            renderUnitChips(v.inVillage, defenseOnly) +
            ' <span style="margin-left:6px;">(' +
            fmtNum(inStat.pop) +
            " pop)</span></div>"
        );
      }
    } else {
      lines.push(
        '<div style="margin:2px 0;"><b>🏠 Na aldeia:</b> ' +
          renderUnitChips(v.inVillage, defenseOnly) +
          ' <b style="margin-left:6px;">(' +
          fmtNum(inStat.pop) +
          " pop · ~" +
          fmtFulls(inStat.pop) +
          " Full)</b></div>"
      );
      if (enrStat.count > 0) {
        lines.push(
          '<div style="margin:2px 0;"><b style="color:#92400e;">🐎 A caminho:</b> ' +
            renderUnitChips(v.enroute, defenseOnly) +
            ' <b style="margin-left:6px;color:#92400e;">(' +
            fmtNum(enrStat.pop) +
            " pop)</b></div>"
        );
      }
      if (awayStat.count > 0) {
        lines.push(
          '<div style="margin:2px 0;"><b style="color:#0369a1;">🚀 Fora da aldeia (apoiando / em movimento):</b> ' +
            renderUnitChips(v.away, defenseOnly) +
            ' <b style="margin-left:6px;color:#0369a1;">(' +
            fmtNum(awayStat.pop) +
            " pop)</b></div>"
        );
      }
      if (recStat.count > 0) {
        lines.push(
          '<div style="margin:2px 0;"><b style="color:#15803d;">🛡️ Apoio recebido (estacionado de fora):</b> ' +
            renderUnitChips(v.received, defenseOnly) +
            ' <b style="margin-left:6px;color:#15803d;">(' +
            fmtNum(recStat.pop) +
            " pop)</b></div>"
        );
      }
    }

    return (
      '<tr>' +
      '<td style="background-color:#fff5da;padding:5px 8px 2px 22px;border-top:1px solid #e5d2a4;">' +
      '<a href="' +
      escapeHtml(villageLinkHref(v)) +
      '" target="_blank" style="font-weight:bold;">' +
      escapeHtml(v.villageName) +
      "</a>" +
      ' <span style="color:#666;font-size:11px;">[' +
      escapeHtml(v.coord) +
      (v.continent ? " · " + escapeHtml(v.continent) : "") +
      "]</span>" +
      atkBadge +
      "</td>" +
      "</tr>" +
      '<tr>' +
      '<td style="background-color:#fff5da;padding:2px 10px 6px 38px;font-size:95%;line-height:1.55;">' +
      lines.join("") +
      "</td>" +
      "</tr>"
    );
  }

  function renderMemberDetailTable(member, defenseOnly, showEmpty, searchTerm) {
    const q = String(searchTerm || "").trim().toLowerCase();
    const playerMatchesQuery = q && member.name.toLowerCase().indexOf(q) !== -1;

    const filteredVillages = member.villages.filter(function (v) {
      if (q && !playerMatchesQuery) {
        const hay = (
          v.villageName +
          " " +
          v.coord +
          " " +
          v.continent
        ).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (showEmpty) return true;
      return (
        hasAnyUnits(v.inVillage, state.units, defenseOnly) ||
        hasAnyUnits(v.enroute, state.units, defenseOnly) ||
        hasAnyUnits(v.away, state.units, defenseOnly) ||
        v.attacks > 0
      );
    });

    const sortedVillages = filteredVillages.slice().sort(function (a, b) {
      if (state.sortBy === "away") {
        return (
          sumUnits(b.away, state.units, defenseOnly).pop -
          sumUnits(a.away, state.units, defenseOnly).pop
        );
      }
      if (state.sortBy === "enroute") {
        return (
          sumUnits(b.enroute, state.units, defenseOnly).pop -
          sumUnits(a.enroute, state.units, defenseOnly).pop
        );
      }
      if (state.sortBy === "received") {
        return (
          sumUnits(b.received, state.units, defenseOnly).pop -
          sumUnits(a.received, state.units, defenseOnly).pop
        );
      }
      if (state.sortBy === "attacks") {
        return (b.attacks || 0) - (a.attacks || 0);
      }
      return (
        sumUnits(b.inVillage, state.units, defenseOnly).pop -
        sumUnits(a.inVillage, state.units, defenseOnly).pop
      );
    });

    const inStat = sumUnits(member.totals.inVillage, state.units, defenseOnly);
    const enrStat = sumUnits(member.totals.enroute, state.units, defenseOnly);
    const awayStat = sumUnits(member.totals.away, state.units, defenseOnly);
    const recStat = sumUnits(member.totals.received, state.units, defenseOnly);
    const ownedStat = member.totals.owned
      ? sumUnits(member.totals.owned, state.units, defenseOnly)
      : null;

    const summaryLines = [
      '<div><b>🏠 Total nas aldeias (' +
        fmtNum(inStat.pop) +
        " pop · ~" +
        fmtFulls(inStat.pop) +
        " Fulls):</b> " +
        renderUnitChips(member.totals.inVillage, defenseOnly) +
        "</div>",
    ];

    if (ownedStat) {
      summaryLines.push(
        '<div style="margin-top:3px;"><b>📊 Total próprio da conta (' +
          fmtNum(ownedStat.pop) +
          " pop · ~" +
          fmtFulls(ownedStat.pop) +
          " Fulls):</b> " +
          renderUnitChips(member.totals.owned, defenseOnly) +
          "</div>"
      );
    }

    if (awayStat.count > 0) {
      summaryLines.push(
        '<div style="margin-top:3px;color:#0369a1;"><b>🚀 Total fora / apoiando outras aldeias (' +
          fmtNum(awayStat.pop) +
          " pop · ~" +
          fmtFulls(awayStat.pop) +
          " Fulls):</b> " +
          renderUnitChips(member.totals.away, defenseOnly) +
          "</div>"
      );
    }

    if (enrStat.count > 0) {
      summaryLines.push(
        '<div style="margin-top:3px;color:#92400e;"><b>🐎 Total a caminho (' +
          fmtNum(enrStat.pop) +
          " pop):</b> " +
          renderUnitChips(member.totals.enroute, defenseOnly) +
          "</div>"
      );
    }

    if (recStat.count > 0) {
      summaryLines.push(
        '<div style="margin-top:3px;color:#15803d;"><b>🛡️ Total blindagem recebida (' +
          fmtNum(recStat.pop) +
          " pop · ~" +
          fmtFulls(recStat.pop) +
          " Fulls):</b> " +
          renderUnitChips(member.totals.received, defenseOnly) +
          "</div>"
      );
    }

    const villagesHtml = sortedVillages.length
      ? sortedVillages
          .map(function (v) {
            return renderVillageRows(v, defenseOnly, "full");
          })
          .join("")
      : '<tr><td style="background:#fff5da;text-align:center;padding:8px;color:#666;">Nenhuma aldeia com tropas neste filtro.</td></tr>';

    return (
      '<table class="vis" width="100%" style="border-collapse:collapse;">' +
      "<tbody>" +
      '<tr><td style="background-color:#FADC9B;padding:6px 10px;line-height:1.6;">' +
      summaryLines.join("") +
      "</td></tr>" +
      villagesHtml +
      "</tbody>" +
      "</table>"
    );
  }

  function renderAwaySection(filteredMembers, defenseOnly) {
    const membersWithAway = filteredMembers
      .map(function (m) {
        return {
          member: m,
          awayStat: sumUnits(m.totals.away, state.units, defenseOnly),
        };
      })
      .filter(function (item) {
        return item.awayStat.count > 0;
      })
      .sort(function (a, b) {
        return b.awayStat.pop - a.awayStat.pop;
      });

    if (!membersWithAway.length) {
      return (
        '<div style="text-align:center;background:#fff5da;padding:10px;color:#666;">' +
        "Nenhuma tropa fora das aldeias detectada nos membros filtrados." +
        "</div>"
      );
    }

    return membersWithAway
      .map(function (item, idx) {
        const m = item.member;
        const st = item.awayStat;
        const originVillages = m.villages
          .filter(function (v) {
            return hasAnyUnits(v.away, state.units, defenseOnly);
          })
          .sort(function (a, b) {
            return (
              sumUnits(b.away, state.units, defenseOnly).pop -
              sumUnits(a.away, state.units, defenseOnly).pop
            );
          });

        const heading =
          "<b>" +
          escapeHtml(m.name) +
          "</b> — " +
          '<span style="color:#0369a1;font-weight:bold;">' +
          fmtNum(st.pop) +
          " pop fora (~" +
          fmtFulls(st.pop) +
          " Fulls)</span>" +
          (originVillages.length
            ? ' <span style="color:#555;font-weight:normal;">(' +
              originVillages.length +
              " aldeia" +
              (originVillages.length === 1 ? "" : "s") +
              " com tropas fora)</span>"
            : ' <span style="color:#666;font-weight:normal;">(detectado via conta total vs em casa)</span>');

        const villageBody = originVillages.length
          ? originVillages
              .map(function (v) {
                return renderVillageRows(v, defenseOnly, "away");
              })
              .join("")
          : '<tr><td style="background:#fff5da;padding:6px 14px;color:#555;">' +
            "Diferença identificada entre o total próprio da conta (aba Tropas) e a soma nas aldeias (aba Defesa). " +
            "Ative o <b>Modo Completo</b> para detalhar por aldeia de origem quando disponível no mundo." +
            "</td></tr>";

        const body =
          '<table class="vis" width="100%"><tbody>' +
          '<tr><td style="background:#FADC9B;padding:6px 10px;">' +
          '<b>🚀 Total de tropas fora de ' +
          escapeHtml(m.name) +
          ":</b> " +
          renderUnitChips(m.totals.away, defenseOnly) +
          " <b>(" +
          fmtNum(st.pop) +
          " pop)</b>" +
          "</td></tr>" +
          villageBody +
          "</tbody></table>";

        return renderExpandableWidget(
          "tsc_away_player_" + idx + "_" + escapeHtml(m.id || idx),
          heading,
          body,
          false
        );
      })
      .join("");
  }

  function renderStackedAndEnrouteSection(filteredMembers, defenseOnly) {
    const entries = [];
    filteredMembers.forEach(function (m) {
      m.villages.forEach(function (v) {
        const recStat = sumUnits(v.received, state.units, defenseOnly);
        const enrStat = sumUnits(v.enroute, state.units, defenseOnly);
        const inStat = sumUnits(v.inVillage, state.units, defenseOnly);
        if (recStat.count > 0 || enrStat.count > 0) {
          entries.push({
            playerName: m.name,
            village: v,
            recStat: recStat,
            enrStat: enrStat,
            inStat: inStat,
            score: recStat.pop + enrStat.pop,
          });
        }
      });
    });

    entries.sort(function (a, b) {
      return b.score - a.score || b.inStat.pop - a.inStat.pop;
    });

    if (!entries.length) {
      return (
        '<div style="text-align:center;background:#fff5da;padding:10px;color:#666;">' +
        "Nenhuma aldeia com apoio externo recebido ou reforços a caminho no momento." +
        "</div>"
      );
    }

    const rows = entries
      .map(function (e) {
        const v = e.village;
        const atk =
          v.attacks > 0
            ? '<span style="background:#b91c1c;color:#fff;padding:1px 5px;border-radius:3px;font-weight:bold;">⚔️ ' +
              v.attacks +
              "</span>"
            : '<span style="color:#888;">0</span>';

        return (
          '<tr style="background:#fff5da;">' +
          '<td style="padding:5px 7px;white-space:nowrap;"><b>' +
          escapeHtml(e.playerName) +
          "</b></td>" +
          '<td style="padding:5px 7px;white-space:nowrap;">' +
          '<a href="' +
          escapeHtml(villageLinkHref(v)) +
          '" target="_blank">' +
          escapeHtml(v.villageName) +
          "</a>" +
          ' <span style="color:#666;font-size:11px;">' +
          escapeHtml(v.coord) +
          " " +
          escapeHtml(v.continent) +
          "</span></td>" +
          '<td style="padding:5px 7px;">' +
          (e.recStat.count > 0
            ? '<b style="color:#15803d;">' +
              fmtNum(e.recStat.pop) +
              " pop (~" +
              fmtFulls(e.recStat.pop) +
              "F)</b><br><span style='font-size:90%;'>" +
              renderUnitChips(v.received, defenseOnly) +
              "</span>"
            : '<span style="color:#888;">—</span>') +
          "</td>" +
          '<td style="padding:5px 7px;">' +
          (e.enrStat.count > 0
            ? '<b style="color:#92400e;">' +
              fmtNum(e.enrStat.pop) +
              " pop (~" +
              fmtFulls(e.enrStat.pop) +
              "F)</b><br><span style='font-size:90%;'>" +
              renderUnitChips(v.enroute, defenseOnly) +
              "</span>"
            : '<span style="color:#888;">—</span>') +
          "</td>" +
          '<td style="padding:5px 7px;white-space:nowrap;"><b>' +
          fmtNum(e.inStat.pop) +
          " pop</b><br><span style='font-size:11px;color:#555;'>~" +
          fmtFulls(e.inStat.pop) +
          " Fulls</span></td>" +
          '<td style="padding:5px 7px;text-align:center;">' +
          atk +
          "</td>" +
          "</tr>"
        );
      })
      .join("");

    return (
      '<table class="vis" width="100%">' +
      "<thead><tr>" +
      "<th>Jogador</th>" +
      "<th>Aldeia</th>" +
      "<th>🛡️ Apoio Estacionado (de fora)</th>" +
      "<th>🐎 Apoios a Caminho</th>" +
      "<th>🏠 Total na Aldeia</th>" +
      "<th>⚔️ Ataques</th>" +
      "</tr></thead>" +
      "<tbody>" +
      rows +
      "</tbody></table>"
    );
  }

  function renderNoPermSection() {
    if (!state.noPermissionMembers.length) return "";
    const mpList = state.noPermissionMembers
      .map(function (m) {
        return m.name;
      })
      .join(";") + ";";

    const listHtml = state.noPermissionMembers
      .map(function (m) {
        return (
          '<span style="display:inline-block;background:#fff5da;border:1px solid #d4b072;padding:2px 7px;margin:2px;border-radius:3px;">' +
          escapeHtml(m.name) +
          ' <small style="color:#9a3412;">(' +
          escapeHtml(m.reason) +
          ")</small></span>"
        );
      })
      .join("");

    const body =
      '<div style="padding:6px 8px;background:#fff5da;">' +
      '<div style="margin-bottom:6px;">' +
      listHtml +
      "</div>" +
      '<div><a href="#" class="btn tsc-copy-noperm-mp" data-mp="' +
      escapeHtml(mpList) +
      '">📋 Copiar nomes para MP (' +
      state.noPermissionMembers.length +
      ")</a></div>" +
      "</div>";

    return renderExpandableWidget(
      "tsc_noperm_widget",
      "⚠️ Membros sem partilha de Defesa / Tropas (" +
        state.noPermissionMembers.length +
        ")",
      body,
      false
    );
  }

  function computeTribeTotals(members) {
    const inVillage = createEmptyUnitMap(state.units);
    const enroute = createEmptyUnitMap(state.units);
    const away = createEmptyUnitMap(state.units);
    const received = createEmptyUnitMap(state.units);
    const owned = createEmptyUnitMap(state.units);
    let totalVillages = 0;
    let totalAttacks = 0;
    let hasOwned = false;

    members.forEach(function (m) {
      totalVillages += m.villageCount;
      totalAttacks += m.totals.attacks || 0;
      if (m.totals.owned) hasOwned = true;
      state.units.forEach(function (u) {
        inVillage[u] += Number(m.totals.inVillage[u]) || 0;
        enroute[u] += Number(m.totals.enroute[u]) || 0;
        away[u] += Number(m.totals.away[u]) || 0;
        received[u] += Number(m.totals.received[u]) || 0;
        if (m.totals.owned) owned[u] += Number(m.totals.owned[u]) || 0;
      });
    });

    return {
      inVillage: inVillage,
      enroute: enroute,
      away: away,
      received: received,
      owned: hasOwned ? owned : null,
      totalVillages: totalVillages,
      totalAttacks: totalAttacks,
    };
  }

  function getFilteredAndSortedMembers() {
    const q = String(state.searchQuery || "").trim().toLowerCase();
    const defOnly = state.defenseOnly;

    const filtered = state.members.filter(function (m) {
      if (!q) return true;
      if (m.name.toLowerCase().indexOf(q) !== -1) return true;
      return m.villages.some(function (v) {
        return (
          (v.villageName + " " + v.coord + " " + v.continent)
            .toLowerCase()
            .indexOf(q) !== -1
        );
      });
    });

    return filtered.slice().sort(function (a, b) {
      if (state.sortBy === "name") {
        return a.name.localeCompare(b.name, "pt");
      }
      if (state.sortBy === "away") {
        return (
          sumUnits(b.totals.away, state.units, defOnly).pop -
          sumUnits(a.totals.away, state.units, defOnly).pop
        );
      }
      if (state.sortBy === "enroute") {
        return (
          sumUnits(b.totals.enroute, state.units, defOnly).pop -
          sumUnits(a.totals.enroute, state.units, defOnly).pop
        );
      }
      if (state.sortBy === "received") {
        return (
          sumUnits(b.totals.received, state.units, defOnly).pop -
          sumUnits(a.totals.received, state.units, defOnly).pop
        );
      }
      if (state.sortBy === "attacks") {
        return (b.totals.attacks || 0) - (a.totals.attacks || 0);
      }
      return (
        sumUnits(b.totals.inVillage, state.units, defOnly).pop -
        sumUnits(a.totals.inVillage, state.units, defOnly).pop
      );
    });
  }

  function renderResultsBody() {
    const $body = $("#tsc_body_container");
    if (!$body.length) return;

    const defOnly = state.defenseOnly;
    const filteredMembers = getFilteredAndSortedMembers();
    const tribeTot = computeTribeTotals(filteredMembers);

    const inStat = sumUnits(tribeTot.inVillage, state.units, defOnly);
    const awayStat = sumUnits(tribeTot.away, state.units, defOnly);
    const enrStat = sumUnits(tribeTot.enroute, state.units, defOnly);
    const recStat = sumUnits(tribeTot.received, state.units, defOnly);

    const modeLabel = defOnly ? "Tropas de Defesa" : "Todas as Tropas";

    // KPI Cards Strip
    const kpiHtml =
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 4px;">' +
      '<div style="flex:1;min-width:170px;background:#fff5da;border:1px solid #c1a264;padding:8px 10px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#666;font-weight:bold;">🏠 NAS ALDEIAS (' +
      modeLabel.toUpperCase() +
      ")</div>" +
      '<div style="font-size:17px;font-weight:bold;color:#3d2200;margin-top:2px;">' +
      fmtNum(inStat.pop) +
      ' pop <span style="font-size:12px;color:#7d510f;">(~' +
      fmtFulls(inStat.pop) +
      " Fulls)</span></div>" +
      '<div style="font-size:11px;color:#555;margin-top:2px;">' +
      filteredMembers.length +
      " membros · " +
      tribeTot.totalVillages +
      " aldeias</div>" +
      "</div>" +
      '<div style="flex:1;min-width:170px;background:#fff5da;border:1px solid #0369a1;padding:8px 10px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#0369a1;font-weight:bold;">🚀 FORA DAS ALDEIAS (APOIANDO)</div>' +
      '<div style="font-size:17px;font-weight:bold;color:#0369a1;margin-top:2px;">' +
      fmtNum(awayStat.pop) +
      ' pop <span style="font-size:12px;">(~' +
      fmtFulls(awayStat.pop) +
      " Fulls)</span></div>" +
      '<div style="font-size:11px;color:#555;margin-top:2px;">Tropas fora em apoio / movimento</div>' +
      "</div>" +
      '<div style="flex:1;min-width:170px;background:#fff5da;border:1px solid #b45309;padding:8px 10px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#92400e;font-weight:bold;">🐎 APOIOS A CAMINHO</div>' +
      '<div style="font-size:17px;font-weight:bold;color:#92400e;margin-top:2px;">' +
      fmtNum(enrStat.pop) +
      ' pop <span style="font-size:12px;">(~' +
      fmtFulls(enrStat.pop) +
      " Fulls)</span></div>" +
      '<div style="font-size:11px;color:#555;margin-top:2px;">Reforços viajando para a tribo</div>' +
      "</div>" +
      '<div style="flex:1;min-width:170px;background:#fff5da;border:1px solid #15803d;padding:8px 10px;border-radius:3px;">' +
      '<div style="font-size:11px;color:#15803d;font-weight:bold;">🛡️ BLINDAGEM RECEBIDA</div>' +
      '<div style="font-size:17px;font-weight:bold;color:#15803d;margin-top:2px;">' +
      fmtNum(recStat.pop) +
      ' pop <span style="font-size:12px;">(~' +
      fmtFulls(recStat.pop) +
      " Fulls)</span></div>" +
      '<div style="font-size:11px;color:#555;margin-top:2px;">⚔️ ' +
      tribeTot.totalAttacks +
      " ataque" +
      (tribeTot.totalAttacks === 1 ? "" : "s") +
      " entrantes</div>" +
      "</div>" +
      "</div>";

    // Tribe-wide Unit Breakdown Banner
    const tribeUnitsHtml =
      '<div style="margin:4px;padding:7px 10px;background:#FADC9B;border:1px solid #c1a264;line-height:1.65;">' +
      "<div><b>🏠 Total nas Aldeias da Tribo:</b> " +
      renderUnitChips(tribeTot.inVillage, defOnly) +
      "</div>" +
      (awayStat.count > 0
        ? '<div style="margin-top:3px;color:#0369a1;"><b>🚀 Total Fora das Aldeias:</b> ' +
          renderUnitChips(tribeTot.away, defOnly) +
          "</div>"
        : "") +
      (enrStat.count > 0
        ? '<div style="margin-top:3px;color:#92400e;"><b>🐎 Total a Caminho:</b> ' +
          renderUnitChips(tribeTot.enroute, defOnly) +
          "</div>"
        : "") +
      "</div>";

    // Section 1: Detailed per member (SupportCounter style expandable widgets!)
    const playersWidgets = filteredMembers.length
      ? filteredMembers
          .map(function (m, idx) {
            const pIn = sumUnits(m.totals.inVillage, state.units, defOnly);
            const pAway = sumUnits(m.totals.away, state.units, defOnly);
            const pEnr = sumUnits(m.totals.enroute, state.units, defOnly);
            const pRec = sumUnits(m.totals.received, state.units, defOnly);

            const badges = [];
            badges.push(
              '<span style="color:#3d2200;">🏠 ' +
                fmtNum(pIn.pop) +
                " pop (~" +
                fmtFulls(pIn.pop) +
                "F)</span>"
            );
            if (pAway.pop > 0) {
              badges.push(
                '<span style="color:#0369a1;">🚀 Fora: ' +
                  fmtNum(pAway.pop) +
                  " pop</span>"
              );
            }
            if (pEnr.pop > 0) {
              badges.push(
                '<span style="color:#92400e;">🐎 A caminho: ' +
                  fmtNum(pEnr.pop) +
                  " pop</span>"
              );
            }
            if (pRec.pop > 0) {
              badges.push(
                '<span style="color:#15803d;">🛡️ Apoio rec.: ' +
                  fmtNum(pRec.pop) +
                  " pop</span>"
              );
            }
            if (m.totals.attacks > 0) {
              badges.push(
                '<span style="background:#b91c1c;color:#fff;padding:0 5px;border-radius:3px;font-size:11px;">⚔️ ' +
                  m.totals.attacks +
                  "</span>"
              );
            }

            const heading =
              "<b>" +
              escapeHtml(m.name) +
              '</b> <span style="color:#666;font-weight:normal;">(' +
              m.villageCount +
              " aldeia" +
              (m.villageCount === 1 ? "" : "s") +
              ")</span> — " +
              badges.join(' <span style="color:#a08040;">|</span> ');

            return renderExpandableWidget(
              "tsc_member_" + idx + "_" + escapeHtml(m.id || idx),
              heading,
              renderMemberDetailTable(
                m,
                defOnly,
                state.showEmptyVillages,
                state.searchQuery
              ),
              Boolean(state.searchQuery && filteredMembers.length <= 5)
            );
          })
          .join("")
      : '<div style="text-align:center;background:#fff5da;padding:12px;color:#666;">Nenhum membro encontrado para esse filtro.</div>';

    const sec1 = renderExpandableWidget(
      "tsc_sec_members",
      "🏰 Defesa nas Aldeias por Membro (" +
        fmtNum(inStat.pop) +
        " pop · ~" +
        fmtFulls(inStat.pop) +
        " Fulls · " +
        filteredMembers.length +
        " membros)",
      playersWidgets,
      true
    );

    // Section 2: Troops Away / Supporting Outside
    const awayCount = filteredMembers.filter(function (m) {
      return hasAnyUnits(m.totals.away, state.units, defOnly);
    }).length;
    const sec2 = renderExpandableWidget(
      "tsc_sec_away",
      "🚀 Tropas Fora das Aldeias / Apoiando Outras (" +
        fmtNum(awayStat.pop) +
        " pop · ~" +
        fmtFulls(awayStat.pop) +
        " Fulls · " +
        awayCount +
        " membro" +
        (awayCount === 1 ? "" : "s") +
        ")",
      renderAwaySection(filteredMembers, defOnly),
      false
    );

    // Section 3: Stacked Villages & En Route Supports
    const stackedCount = filteredMembers.reduce(function (acc, m) {
      return (
        acc +
        m.villages.filter(function (v) {
          return (
            hasAnyUnits(v.received, state.units, defOnly) ||
            hasAnyUnits(v.enroute, state.units, defOnly)
          );
        }).length
      );
    }, 0);
    const sec3 = renderExpandableWidget(
      "tsc_sec_stacked",
      "🛡️ Aldeias Blindadas (Apoio Recebido) & Reforços a Caminho (" +
        stackedCount +
        " aldeia" +
        (stackedCount === 1 ? "" : "s") +
        " · " +
        fmtNum(recStat.pop + enrStat.pop) +
        " pop)",
      renderStackedAndEnrouteSection(filteredMembers, defOnly),
      false
    );

    const sec4 = renderNoPermSection();

    $body.html(kpiHtml + tribeUnitsHtml + sec1 + sec2 + sec3 + sec4);
  }

  // =========================================================================
  // Export Builders (Plain Text + Tribal Wars BBCode)
  // =========================================================================

  function formatUnitsInlineText(unitMap, defenseOnly) {
    const parts = [];
    state.units.forEach(function (u) {
      if (defenseOnly && !isDefenseUnit(u)) return;
      const n = Number(unitMap && unitMap[u]) || 0;
      if (n > 0) parts.push(getUnitShort(u) + ":" + fmtNum(n));
    });
    return parts.join(" / ") || "0";
  }

  function buildPlainTextReport() {
    const defOnly = state.defenseOnly;
    const members = getFilteredAndSortedMembers();
    const tot = computeTribeTotals(members);
    const inS = sumUnits(tot.inVillage, state.units, defOnly);
    const awS = sumUnits(tot.away, state.units, defOnly);
    const enS = sumUnits(tot.enroute, state.units, defOnly);
    const reS = sumUnits(tot.received, state.units, defOnly);

    const lines = [
      "=== " + SCRIPT_NAME + " ===",
      "Tribo: " + (state.tribeName || "-") + " | Leitura: " + (state.scannedAt || "-"),
      "Filtro: " + (defOnly ? "Somente Defesa" : "Todas as Unidades"),
      "Nas Aldeias: " + fmtNum(inS.pop) + " pop (~" + fmtFulls(inS.pop) + " Fulls) | " + formatUnitsInlineText(tot.inVillage, defOnly),
      "Fora / Apoiando: " + fmtNum(awS.pop) + " pop (~" + fmtFulls(awS.pop) + " Fulls) | " + formatUnitsInlineText(tot.away, defOnly),
      "A Caminho: " + fmtNum(enS.pop) + " pop (~" + fmtFulls(enS.pop) + " Fulls) | " + formatUnitsInlineText(tot.enroute, defOnly),
      "Blindagem Recebida: " + fmtNum(reS.pop) + " pop (~" + fmtFulls(reS.pop) + " Fulls)",
      "",
    ];

    members.forEach(function (m) {
      const mIn = sumUnits(m.totals.inVillage, state.units, defOnly);
      const mAw = sumUnits(m.totals.away, state.units, defOnly);
      const mEn = sumUnits(m.totals.enroute, state.units, defOnly);
      lines.push(
        "[" +
          m.name +
          "] " +
          m.villageCount +
          " aldeias | Na aldeia: " +
          fmtNum(mIn.pop) +
          " pop | Fora: " +
          fmtNum(mAw.pop) +
          " pop | A caminho: " +
          fmtNum(mEn.pop) +
          " pop" +
          (m.totals.attacks > 0 ? " | Ataques: " + m.totals.attacks : "")
      );

      m.villages.forEach(function (v) {
        const vIn = sumUnits(v.inVillage, state.units, defOnly);
        const vEn = sumUnits(v.enroute, state.units, defOnly);
        const vAw = sumUnits(v.away, state.units, defOnly);
        const vRe = sumUnits(v.received, state.units, defOnly);
        if (!state.showEmptyVillages && !vIn.count && !vEn.count && !vAw.count && !v.attacks) {
          return;
        }
        lines.push(
          "  - " +
            v.coord +
            " (" +
            v.continent +
            ") " +
            v.villageName +
            (v.attacks > 0 ? " [" + v.attacks + " atk]" : "")
        );
        lines.push("      Na aldeia (" + fmtNum(vIn.pop) + " pop): " + formatUnitsInlineText(v.inVillage, defOnly));
        if (vEn.count > 0) {
          lines.push("      A caminho (" + fmtNum(vEn.pop) + " pop): " + formatUnitsInlineText(v.enroute, defOnly));
        }
        if (vAw.count > 0) {
          lines.push("      Fora (" + fmtNum(vAw.pop) + " pop): " + formatUnitsInlineText(v.away, defOnly));
        }
        if (vRe.count > 0) {
          lines.push("      Apoio recebido (" + fmtNum(vRe.pop) + " pop): " + formatUnitsInlineText(v.received, defOnly));
        }
      });
      lines.push("");
    });

    if (state.noPermissionMembers.length) {
      lines.push(
        "Sem partilha (" +
          state.noPermissionMembers.length +
          "): " +
          state.noPermissionMembers
            .map(function (x) {
              return x.name;
            })
            .join(", ")
      );
    }

    return lines.join("\n").trim();
  }

  function buildBBCodeReport() {
    const defOnly = state.defenseOnly;
    const members = getFilteredAndSortedMembers();
    const tot = computeTribeTotals(members);
    const inS = sumUnits(tot.inVillage, state.units, defOnly);
    const awS = sumUnits(tot.away, state.units, defOnly);
    const enS = sumUnits(tot.enroute, state.units, defOnly);

    const lines = [
      "[b]🛡️ " + SCRIPT_NAME + " — " + (state.tribeName || "Tribo") + "[/b]",
      "[i]Leitura: " + (state.scannedAt || "-") + " | Filtro: " + (defOnly ? "Somente Defesa" : "Todas as Unidades") + "[/i]",
      "",
      "[b]🏠 Total nas Aldeias:[/b] " + fmtNum(inS.pop) + " pop (~" + fmtFulls(inS.pop) + " Fulls) — " + formatUnitsInlineText(tot.inVillage, defOnly),
      "[b]🚀 Total Fora / Apoiando:[/b] " + fmtNum(awS.pop) + " pop (~" + fmtFulls(awS.pop) + " Fulls) — " + formatUnitsInlineText(tot.away, defOnly),
      "[b]🐎 Total a Caminho:[/b] " + fmtNum(enS.pop) + " pop (~" + fmtFulls(enS.pop) + " Fulls) — " + formatUnitsInlineText(tot.enroute, defOnly),
      "",
      "[table][**]Jogador[||]Aldeias[||]Na Aldeia (pop)[||]Fora (pop)[||]A Caminho (pop)[||]Ataques[/**]",
    ];

    members.forEach(function (m) {
      const mIn = sumUnits(m.totals.inVillage, state.units, defOnly);
      const mAw = sumUnits(m.totals.away, state.units, defOnly);
      const mEn = sumUnits(m.totals.enroute, state.units, defOnly);
      lines.push(
        "[*][player]" +
          m.name +
          "[/player][|]" +
          m.villageCount +
          "[|]" +
          fmtNum(mIn.pop) +
          " (~" +
          fmtFulls(mIn.pop) +
          "F)[|]" +
          fmtNum(mAw.pop) +
          " (~" +
          fmtFulls(mAw.pop) +
          "F)[|]" +
          fmtNum(mEn.pop) +
          "[|]" +
          (m.totals.attacks || 0)
      );
    });
    lines.push("[/table]");
    lines.push("");

    lines.push("[spoiler=Detalhamento por Aldeia]");
    members.forEach(function (m) {
      const mIn = sumUnits(m.totals.inVillage, state.units, defOnly);
      const mAw = sumUnits(m.totals.away, state.units, defOnly);
      lines.push(
        "[b][player]" +
          m.name +
          "[/player][/b] — Na aldeia: " +
          fmtNum(mIn.pop) +
          " pop | Fora: " +
          fmtNum(mAw.pop) +
          " pop"
      );
      m.villages.forEach(function (v) {
        const vIn = sumUnits(v.inVillage, state.units, defOnly);
        const vEn = sumUnits(v.enroute, state.units, defOnly);
        const vAw = sumUnits(v.away, state.units, defOnly);
        if (!state.showEmptyVillages && !vIn.count && !vEn.count && !vAw.count) return;
        let row =
          "• [coord]" +
          v.coord +
          "[/coord] — Casa: " +
          formatUnitsInlineText(v.inVillage, defOnly) +
          " (" +
          fmtNum(vIn.pop) +
          " pop)";
        if (vAw.count > 0) {
          row += " | [color=#0369a1]Fora: " + formatUnitsInlineText(v.away, defOnly) + " (" + fmtNum(vAw.pop) + " pop)[/color]";
        }
        if (vEn.count > 0) {
          row += " | [color=#92400e]A caminho: " + formatUnitsInlineText(v.enroute, defOnly) + " (" + fmtNum(vEn.pop) + " pop)[/color]";
        }
        lines.push(row);
      });
      lines.push("");
    });
    lines.push("[/spoiler]");

    return lines.join("\n").trim();
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          UI.SuccessMessage(successMsg);
        })
        .catch(function () {
          fallbackCopy(text, successMsg);
        });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      UI.SuccessMessage(successMsg);
    } catch (e) {
      UI.ErrorMessage("Não foi possível copiar automaticamente.");
    }
    document.body.removeChild(ta);
  }

  // =========================================================================
  // Progress & Shell Rendering
  // =========================================================================

  function setProgress(pct, label, showCancel) {
    const $barWrap = $("#tsc_progress_wrap");
    if (!$barWrap.length) return;
    if (pct == null) {
      $barWrap.hide();
      return;
    }
    $barWrap.show();
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    $("#tsc_progress_fill").css("width", clamped + "%");
    $("#tsc_progress_text").text(label || "");
    $("#tsc_btn_cancel").toggle(Boolean(showCancel));
  }

  function mountShell() {
    const html =
      '<div id="tsc_result_box" style="margin:12px 0;background:#f4e4bc;border:2px solid #7d510f;padding:8px;box-shadow:0 2px 6px rgba(0,0,0,0.2);">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;border-bottom:1px solid #c1a264;padding-bottom:6px;margin-bottom:6px;">' +
      '<div>' +
      '<h3 style="margin:0;color:#3d2200;font-size:15px;">🛡️ ' +
      escapeHtml(SCRIPT_NAME) +
      ' <small style="font-weight:normal;color:#7d510f;">' +
      escapeHtml(SCRIPT_VERSION) +
      "</small></h3>" +
      '<div id="tsc_subtitle" style="font-size:11px;color:#5c3c10;margin-top:2px;">Iniciando leitura da tribo (Defesa + Tropas dos Membros)...</div>' +
      "</div>" +
      '<div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;">' +
      '<a href="#" class="btn" id="tsc_btn_rescan">🔄 Atualizar</a>' +
      '<a href="#" class="btn" id="tsc_btn_expand_all">➕ Expandir</a>' +
      '<a href="#" class="btn" id="tsc_btn_collapse_all">➖ Recolher</a>' +
      '<a href="#" class="btn" id="tsc_btn_copy_txt">📋 Copiar Texto</a>' +
      '<a href="#" class="btn" id="tsc_btn_copy_bb">📋 Copiar BBCode</a>' +
      '<a href="#" class="btn" id="tsc_btn_close">✖ Fechar</a>' +
      "</div>" +
      "</div>" +
      // Controls & Filters
      '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:#ead5a2;border:1px solid #c1a264;padding:6px 8px;margin-bottom:6px;font-size:12px;">' +
      '<label style="display:inline-flex;align-items:center;gap:4px;">🔍 <input type="text" id="tsc_search" placeholder="Filtrar jogador, aldeia, 513|460, K45..." style="width:220px;padding:2px 5px;"></label>' +
      '<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;" title="Exibe somente unidades defensivas (L, E, A, X, CP, Cat, Pal, Mil)"><input type="checkbox" id="tsc_chk_defonly" checked> <b>Somente Defesa</b></label>' +
      '<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;" title="Lê também a aba Tropas individual de cada membro para separar tropas fora e apoio recebido por aldeia"><input type="checkbox" id="tsc_chk_deep" checked> <b>Modo Completo (Aldeia + Fora)</b></label>' +
      '<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="tsc_chk_empty"> Mostrar vazias</label>' +
      '<label style="display:inline-flex;align-items:center;gap:4px;">Ordenar: <select id="tsc_sort">' +
      '<option value="inVillage">Maior defesa na aldeia</option>' +
      '<option value="away">Maior defesa fora</option>' +
      '<option value="enroute">Maior a caminho</option>' +
      '<option value="received">Maior blindagem recebida</option>' +
      '<option value="attacks">Mais ataques chegando</option>' +
      '<option value="name">Nome (A–Z)</option>' +
      "</select></label>" +
      "</div>" +
      // Progress bar
      '<div id="tsc_progress_wrap" style="margin:6px 0;padding:6px 8px;background:#fff5da;border:1px solid #c1a264;display:none;">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">' +
      '<span id="tsc_progress_text" style="font-weight:bold;color:#3d2200;font-size:12px;">Preparando...</span>' +
      '<a href="#" class="btn" id="tsc_btn_cancel" style="padding:1px 6px;font-size:11px;">Parar leitura</a>' +
      "</div>" +
      '<div style="width:100%;height:10px;background:#e5d2a4;border:1px solid #a08040;border-radius:2px;overflow:hidden;">' +
      '<div id="tsc_progress_fill" style="width:0%;height:100%;background:#6c8f1d;transition:width 0.15s;"></div>' +
      "</div>" +
      "</div>" +
      // Main Results Body
      '<div id="tsc_body_container"></div>' +
      '<div style="text-align:right;font-style:italic;font-size:85%;padding:6px 10px 2px;color:#5c3c10;">' +
      "Criado por " +
      escapeHtml(AUTHOR) +
      " · Estilo SupportCounter + Overwatch Aristocracia" +
      "</div>" +
      "</div>";

    const $anchor = $("#content_value").length
      ? $("#content_value")
      : $("#contentContainer").length
      ? $("#contentContainer")
      : $("#mobileHeader").length
      ? $("#mobileHeader")
      : $("body");

    $anchor.first().prepend(html);
    bindEvents();
  }

  function bindEvents() {
    const $root = $("#tsc_result_box");

    // Delegated expandable widget toggle (zero global scope dependency)
    $root.on("click", ".tsc-widget-head", function () {
      const $widget = $(this).closest(".tsc-widget");
      const $body = $widget.children(".tsc-widget-body");
      const $icon = $(this).find(".tsc-toggle-icon").first();
      const isVisible = $body.is(":visible");
      if (isVisible) {
        $body.hide();
        $icon.attr("src", toggleIconUrl(false));
      } else {
        $body.show();
        $icon.attr("src", toggleIconUrl(true));
      }
    });

    $root.on("click", "#tsc_btn_close", function (e) {
      e.preventDefault();
      state.cancelled = true;
      $root.remove();
    });

    $root.on("click", "#tsc_btn_cancel", function (e) {
      e.preventDefault();
      state.cancelled = true;
      UI.InfoMessage("Leitura interrompida. Exibindo dados já coletados...");
    });

    $root.on("click", "#tsc_btn_rescan", function (e) {
      e.preventDefault();
      runScan();
    });

    $root.on("click", "#tsc_btn_expand_all", function (e) {
      e.preventDefault();
      $root.find(".tsc-widget-body").show();
      $root.find(".tsc-toggle-icon").attr("src", toggleIconUrl(true));
    });

    $root.on("click", "#tsc_btn_collapse_all", function (e) {
      e.preventDefault();
      $root.find(".tsc-widget-body").hide();
      $root.find(".tsc-toggle-icon").attr("src", toggleIconUrl(false));
    });

    $root.on("click", "#tsc_btn_copy_txt", function (e) {
      e.preventDefault();
      if (!state.members.length) {
        UI.ErrorMessage("Aguarde a leitura terminar antes de copiar.");
        return;
      }
      copyToClipboard(buildPlainTextReport(), "Relatório em texto copiado!");
    });

    $root.on("click", "#tsc_btn_copy_bb", function (e) {
      e.preventDefault();
      if (!state.members.length) {
        UI.ErrorMessage("Aguarde a leitura terminar antes de copiar.");
        return;
      }
      copyToClipboard(
        buildBBCodeReport(),
        "Relatório em BBCode copiado para o fórum/MP!"
      );
    });

    $root.on("click", ".tsc-copy-noperm-mp", function (e) {
      e.preventDefault();
      const mp = $(this).attr("data-mp") || "";
      if (mp) {
        copyToClipboard(mp, "Lista de destinatários para MP copiada!");
      }
    });

    $root.on("input", "#tsc_search", function () {
      state.searchQuery = $(this).val() || "";
      renderResultsBody();
    });

    $root.on("change", "#tsc_chk_defonly", function () {
      state.defenseOnly = $(this).is(":checked");
      renderResultsBody();
    });

    $root.on("change", "#tsc_chk_empty", function () {
      state.showEmptyVillages = $(this).is(":checked");
      renderResultsBody();
    });

    $root.on("change", "#tsc_chk_deep", function () {
      state.deepMode = $(this).is(":checked");
      UI.InfoMessage(
        state.deepMode
          ? "Modo Completo ativado. Clique em Atualizar para reler com detalhes por aldeia."
          : "Modo Rápido ativado (lê só Defesa + resumo geral de Tropas)."
      );
    });

    $root.on("change", "#tsc_sort", function () {
      state.sortBy = $(this).val() || "inVillage";
      renderResultsBody();
    });
  }

  // =========================================================================
  // Tribe Aristocracy Data Collector
  // =========================================================================

  async function runScan() {
    if (state.busy) {
      UI.InfoMessage("Já existe uma leitura em andamento. Aguarde...");
      return;
    }

    state.busy = true;
    state.cancelled = false;
    state.members = [];
    state.noPermissionMembers = [];
    state.deepMode = $("#tsc_chk_deep").is(":checked");

    try {
      setProgress(3, "Verificando permissão de aristocracia (Membros → Defesa)...", true);
      const firstDefHtml = await $.get(buildGameUrl("ally&mode=members_defense"));
      const defOptions = parseMemberOptions(firstDefHtml);

      if (!defOptions.length) {
        setProgress(null);
        const msg =
          "Não foi possível acessar a Defesa dos Membros. Confirme que você está numa tribo e possui permissão de Aristocracia (Administrador / Fundador).";
        $("#tsc_subtitle").html('<span style="color:#b91c1c;font-weight:bold;">' + msg + "</span>");
        UI.ErrorMessage(msg);
        return;
      }

      // Identify tribe name
      const pageTribe = $(firstDefHtml)
        .find("#content_value h2")
        .first()
        .text()
        .split("(")[0]
        .trim();
      const gameTribeTag =
        (game_data.player && (game_data.player.ally_tag || "")) || "";
      state.tribeName =
        [gameTribeTag, pageTribe]
          .filter(Boolean)
          .filter(function (v, idx, arr) {
            return arr.indexOf(v) === idx;
          })
          .join(" — ") || "Tribo";

      // Fetch members_troops overview (1 request for all players' account-wide owned troops!)
      setProgress(8, "Lendo visão geral de tropas próprias (Membros → Tropas)...", true);
      await wait(REQUEST_PAUSE_MS);

      let overviewMap = new Map();
      let troopsOptionsById = new Map();
      try {
        const overviewHtml = await $.get(buildGameUrl("ally&mode=members_troops"));
        const ov = parseMembersTroopsOverview(overviewHtml, state.units);
        if (ov.units && ov.units.length) {
          state.units = ov.units.slice();
        }
        ov.roster.forEach(function (r) {
          if (r.id) overviewMap.set(String(r.id), r);
          overviewMap.set("name:" + normName(r.name), r);
        });
        ov.members.forEach(function (opt) {
          troopsOptionsById.set(String(opt.id), opt);
        });
      } catch (err) {
        console.warn("[TribeSupportCounter] Falha opcional ao ler members_troops overview:", err);
      }

      const totalMembers = defOptions.length;
      const audited = [];
      const noPerm = [];

      for (let i = 0; i < totalMembers; i += 1) {
        if (state.cancelled) break;
        const memberOpt = defOptions[i];
        const pct = 10 + ((i + 1) / totalMembers) * 88;
        const ovRow =
          overviewMap.get(String(memberOpt.id)) ||
          overviewMap.get("name:" + normName(memberOpt.name)) ||
          null;
        const troopOpt = troopsOptionsById.get(String(memberOpt.id)) || null;

        if (memberOpt.noPermission) {
          noPerm.push({
            id: memberOpt.id,
            name: memberOpt.name,
            reason: "Defesa sem permissão",
          });
          setProgress(
            pct,
            "Pulando " +
              memberOpt.name +
              " (sem permissão) — " +
              (i + 1) +
              "/" +
              totalMembers,
            true
          );
          continue;
        }

        setProgress(
          pct,
          "Lendo Defesa de " +
            memberOpt.name +
            " (" +
            (i + 1) +
            "/" +
            totalMembers +
            ")...",
          true
        );

        let defParsed = null;
        try {
          const defHtml = await $.get(
            buildGameUrl(
              "ally&mode=members_defense&player_id=" +
                encodeURIComponent(memberOpt.id)
            )
          );
          defParsed = parseMemberVillageTable(
            defHtml,
            memberOpt.name,
            state.units
          );
          if (defParsed.units && defParsed.units.length && defParsed.villages.length) {
            state.units = defParsed.units.slice();
          }
        } catch (err) {
          console.warn(
            "[TribeSupportCounter] Erro ao ler defesa de " + memberOpt.name,
            err
          );
        }

        let troopsDetail = null;
        const canReadMemberTroops =
          state.deepMode &&
          (!troopOpt || !troopOpt.noPermission) &&
          (!ovRow || ovRow.shared !== false);

        if (canReadMemberTroops && !state.cancelled) {
          await wait(REQUEST_PAUSE_MS);
          setProgress(
            pct,
            "Lendo Tropas Próprias/Fora de " +
              memberOpt.name +
              " (" +
              (i + 1) +
              "/" +
              totalMembers +
              ")...",
            true
          );
          try {
            const trHtml = await $.get(
              buildGameUrl(
                "ally&mode=members_troops&player_id=" +
                  encodeURIComponent(memberOpt.id)
              )
            );
            troopsDetail = parseMemberVillageTable(
              trHtml,
              memberOpt.name,
              state.units
            );
          } catch (err) {
            console.warn(
              "[TribeSupportCounter] Erro opcional ao ler tropas de " +
                memberOpt.name,
              err
            );
          }
        }

        const hasDefVillages = Boolean(defParsed && defParsed.villages.length);
        const hasHiddenDef = Boolean(defParsed && defParsed.hasHidden);

        if (!hasDefVillages || hasHiddenDef) {
          noPerm.push({
            id: memberOpt.id,
            name: memberOpt.name,
            reason: hasHiddenDef
              ? "Defesa oculta (?)"
              : "Sem aldeias/partilha de defesa",
          });
        } else {
          if (ovRow && ovRow.shared === false) {
            noPerm.push({
              id: memberOpt.id,
              name: memberOpt.name,
              reason: "Tropas gerais sem partilha (?)",
            });
          }
          audited.push(
            buildMemberAudit({
              id: memberOpt.id,
              name: memberOpt.name,
              points: ovRow ? ovRow.points : 0,
              units: state.units,
              defenseData: defParsed,
              troopsDetail: troopsDetail,
              troopBag: ovRow && ovRow.shared ? ovRow.owned : null,
              sharedDefense: !hasHiddenDef,
              sharedTroops: Boolean(ovRow && ovRow.shared),
            })
          );
        }

        if (i < totalMembers - 1 && !state.cancelled) {
          await wait(REQUEST_PAUSE_MS);
        }
      }

      state.members = audited;
      state.noPermissionMembers = noPerm;
      state.scannedAt = new Date().toLocaleString("pt-BR");

      setProgress(null);
      $("#tsc_subtitle").html(
        "<b>Tribo:</b> " +
          escapeHtml(state.tribeName) +
          " · <b>Membros lidos:</b> " +
          audited.length +
          "/" +
          totalMembers +
          (noPerm.length
            ? ' · <span style="color:#b91c1c;">' +
              noPerm.length +
              " sem partilha completa</span>"
            : "") +
          " · <b>Atualizado:</b> " +
          escapeHtml(state.scannedAt) +
          (state.cancelled ? " <i>(leitura parcial)</i>" : "")
      );

      renderResultsBody();
      UI.SuccessMessage(
        "Auditoria concluída: " +
          audited.length +
          " membro(s) analisado(s) em " +
          state.tribeName +
          "."
      );
    } catch (err) {
      setProgress(null);
      console.error("[TribeSupportCounter] Erro fatal:", err);
      UI.ErrorMessage(
        "Erro durante a leitura da tribo: " + String((err && err.message) || err)
      );
    } finally {
      state.busy = false;
    }
  }

  mountShell();
  runScan();
})(typeof window !== "undefined" ? window : globalThis);

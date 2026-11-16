# 🔮 MemPalace Note: Desequipador em Massa de Relíquias + Seletor de Manter (v1.1.0) — OND BR143

**Data:** 16/11/2026  
**Projeto:** Tribal Wars (TW) / Repositório `Azuelos/tw-toolkit`  
**Autor:** Azuelos (@jhonatanazuelosoficial)  
**Mundo:** BR143 (`br143.tribalwars.com.br`)  
**Arquivos Principais:** `~/Desktop/TW/RelicFusionPTBR.js` e `~/Desktop/TW/relicFusion.js`  

---

## 1. Contexto & Necessidade do Usuário
- Para que o jogador possa realizar fusões de relíquias em lote ou reorganizar sua distribuição em dezenas/centenas de aldeias, as relíquias equipadas (`village_id !== null`) ficavam bloqueadas para fusão.
- Desequipar manualmente de aldeia em aldeia exigia entrar individualmente em cada tesouraria (`screen=relic_system`).
- Foi implementada na versão **v1.1.0** a funcionalidade de **Desequipar em Massa** com o **Seletor de Quais Manter** (seguindo o mesmo padrão do `MassBuddyAcceptPTBR.js`).

---

## 2. Mecânica e Endpoints In-Game (InnoGames)
- **Endpoint AJAX:** `TribalWars.post("relic_system", { ajaxaction: "remove_relic", village: villageId }, {}, callback, errorCallback)`
- **Injeção de Aldeia:** Ao enviar o parâmetro `village: villageId` no objeto de parâmetros da URL (`buildURL`), o motor do jogo executa a remoção direcionada àquela aldeia específica, sem exigir reload de página.
- **Resposta:** `{ relics: [...], village_id: ..., can_equip: ... }`. O array `relics` atualizado devolve a relíquia com `village_id = null`.
- **Sincronização Nativa:** Atualiza `window.RelicSystem.Inventory.updateData()` e `updateUI()` em tempo real se o jogador estiver com a Tesouraria aberta na tela.

---

## 3. Funcionalidades da Nova Aba (🛡️ Desequipar em Massa)
1. **Aba Exclusiva com Badge Contadora:** Exibe o número exato de relíquias atualmente alocadas em aldeias.
2. **Seletor Interativo de Manter (Keep Selector):**
   - Todas as relíquias equipadas vêm marcadas por padrão como `🚨 DESEQUIPAR`.
   - Com 1 clique no botão do card ou nos atalhos rápidos, o jogador altera o estado para `🛡️ MANTER NA ALDEIA` (o card fica verde e protegido).
3. **Atalhos Rápidos de Seleção:**
   - `☑️ Desequipar Todas`
   - `☐ Manter Todas`
   - `⭐ Manter Favoritas` (desmarca automaticamente relíquias com marcação de estrela)
   - `👑 Manter 3★ e 4★` (desmarca automaticamente qualidades Superior e Reconhecido)
4. **Resolução de Nomes de Aldeias:** Mapeia `village_id` para nome e coordenadas `(XXX|YYY)` consultando `game_data`, elementos do DOM e fallback background overview.
5. **Filtros Dinâmicos:**
   - Por Qualidade (0★ Shoddy a 4★ Renowned)
   - Por Status (Prontas sem cooldown vs Em cooldown de 24h)
   - Busca em tempo real por nome de relíquia ou aldeia.
6. **Execução Segura em Lote (Batch):**
   - Confirmação de segurança alertando a quantidade exata a ser desequipada.
   - Jitter dinâmico anti-detecção (delay configurável 350ms a 1200ms com variação aleatória de ms).
   - Barra de progresso visual em gradiente de alerta e log detalhado em tempo real.
   - Ao concluir, o inventário é recalculado e as relíquias liberadas ficam disponíveis imediatamente na aba de Fusão para upgrade em cascata.

---

## 4. Quickbar (Barra de Atalhos)
```javascript
javascript:(function(){const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/RelicFusionPTBR.js?_='+Date.now();document.head.appendChild(s);})();void(0);
```

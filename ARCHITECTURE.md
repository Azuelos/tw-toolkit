# ARCHITECTURE.md — TW Toolkit

## Visão Geral
Toolkit em JavaScript (Client-side / Userscript / Quickbar) para o jogo Tribal Wars.

## Estrutura do Projeto
- `TribeSupportCounterPTBR.js`: Contador de Defesa & Apoios da Tribo (Aristocracia) — Inspirado no `SupportCounter.js` + Overwatch Aristocracia. Lê `ally&mode=members_defense` e `ally&mode=members_troops` (visão geral + individual) para exibir em widgets expansíveis nativos todas as tropas de defesa nas aldeias dos membros, tropas fora/apoiando outras aldeias, reforços a caminho, blindagens recebidas, ataques entrantes, filtro por jogador/aldeia/coord/K, alerta de membros sem partilha e exportação em Texto/BBCode.
- `MassBuddyAcceptPTBR.js` / `massBuddyAccept.js`: Gerenciador de Amizades em Massa (Mass Buddy Approver & Cleaner) — OND BR143 com interface Dark/Glassmorphism, aprovação em lote de pedidos de amizade recebidos com checkboxes individuais de desmarcação, aba de exclusão em massa de amigos atuais (marcando todos por padrão e permitindo desmarcar quem deseja manter), envio em massa de convites para amigos sugeridos, cancelamento de convites enviados, jitter dinâmico anti-detecção e suporte a execução em segundo plano em qualquer tela do jogo.
- `SiegePokerPTBR.js` / `siegePoker.js`: Póquer de Cerco AI — Assistente Tático & Otimizador de Mãos e Descarte (Siege Poker Optimizer) para o evento "Póquer de Cerco" do Tribal Wars BR143 com interface Dark/Glassmorphism, motor de cálculo exaustivo de 218 combinações de poker, seleção com 1 clique de melhor mão letal, estrategista de descarte ótimo com cálculo de outs e probabilidades (Flush Draw, Straight Draw, Trips, Pares), rastreador de baralho e modo semi-automático seguro com proteção estrita contra gasto de Pontos Premium.
- `RelicFusionPTBR.js` / `relicFusion.js`: Fusão, Otimizador e Desequipador em Massa de Relíquias (Relic Fusion Optimizer & Mass Unequipper v1.1.0) — OND BR143 com interface neomórfica Dark/Glassmorphism, aba de desequipamento em lote com seletor interativo de relíquias para manter (marcando todas por padrão para desequipar e permitindo proteger quem deseja manter), mapeamento de nomes de aldeias, simulação de receitas prioritárias, fusão em cascata recursiva e jitter dinâmico anti-detecção.
- `MassAttackPlannerPTBR.js` / `massAttackPlanner.js`: Planejador de Ataques em Massa (Mass Attack Planner) — In-game modal escuro, cálculo de velocidades e distâncias nativo, atalhos de chegada, auto-detecção de aldeias e abertura direta de Praça de Reunião com alvo pré-preenchido.
- `WHBalancerPTBR.js`: Balanceador de Armazém Inteligente — OND BR143 com interface neomórfica Dark e distribuição otimizada de recursos.
- `ssp.js`: Single Screen Planner (SSP) — Planejador de ataques e snipes em tela única com detecção automática de nobres entrantes, grupos e exportação BBCode.
- `ofensivas-academia.js`: Censo da tribo por jogador (Tropas e Edifícios) com listas de 9k/18k.
- `overwatch-tropas.js`: Bookmarklet de tropas para alimentação manual/auxiliar do Overwatch.
- `tw_overdosee_toolkit.js`: Script contendo módulos de FarmFinder, AutoFarm, AttackPlanner, CommandSniper, NobleTrain, ResourceHUD e IncomingAnalyzer.
- Repositório remoto: GitHub `Azuelos/tw-toolkit` servido via CDN jsDelivr.

## Formato de Execução via Barra Rápida (Quickbar)

### Contador de Defesa & Apoios da Tribo (Aristocracia):
```javascript
javascript:$.getScript("https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/TribeSupportCounterPTBR.js");void(0);
```
*Ou formato 100% à prova de CSP:*
```javascript
javascript:(function(){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/TribeSupportCounterPTBR.js?_='+Date.now();document.head.appendChild(s);})();void(0);
```

### Aprovador de Amizades em Massa (Mass Buddy Approver):
```javascript
javascript:(function(){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/MassBuddyAcceptPTBR.js?_='+Date.now();document.head.appendChild(s);})();void(0);
```
*Ou formato alternativo via jQuery:*
```javascript
javascript:$.getScript("https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/MassBuddyAcceptPTBR.js");void(0);
```

### Póquer de Cerco AI (Siege Poker Optimizer):
```javascript
javascript:(function(){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@v1.2.2/SiegePokerPTBR.js';document.head.appendChild(s);})();void(0);
```
> ⚠️ **Nota CSP:** Nunca utilize `$.getScript()`, pois o jQuery invoca `eval()` internamente e é bloqueado pela Content Security Policy da InnoGames. O formato acima com `document.createElement('script')` é 100% à prova de CSP.

### Fusão de Relíquias Inteligente (Relic Fusion Optimizer):
```javascript
javascript:(function(){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/RelicFusionPTBR.js?_='+Date.now();document.head.appendChild(s);})();void(0);
```
*Ou formato alternativo via jQuery:*
```javascript
javascript:$.getScript("https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/RelicFusionPTBR.js");void(0);
```

### Planejador de Ataques em Massa (Mass Attack Planner):
```javascript
javascript:$.getScript("https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/MassAttackPlannerPTBR.js");void(0);
```

### Balanceador de Armazém:
```javascript
javascript:$.getScript("https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/WHBalancerPTBR.js");void(0);
```

### Single Screen Planner (SSP):
```javascript
javascript:$.getScript("https://cdn.jsdelivr.net/gh/Azuelos/tw-toolkit@main/ssp.js");void(0);
```


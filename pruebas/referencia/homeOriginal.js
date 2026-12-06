// Lógica ORIGINAL de pages/Home.jsx (antes de extraerla a game/acciones.js),
// copiada tal cual y adaptada solo para devolver el resultado en vez de
// llamar a commit/setState. Sirve de referencia para comprobar que la
// refactorización conserva exactamente el comportamiento.
import { CONFIG } from '../../src/game/config';
import { chestSlots, pickRelic } from '../../src/game/chests';
import { numeroRanurasAmuleto as amuletSlots, numeroRanurasConsumibles as slotCount } from '../../src/game/save';
import { buyNode, statLevel } from '../../src/game/tree';

// Cada función devuelve el guardado nuevo, o null si el original no llamaba a commit.
export const original = {
  startRun(save) {
    const count = slotCount(save);
    const slots = (save.loadout.consumibles || []).filter(Boolean).slice(0, count);
    const consumibles = { ...save.consumibles };
    slots.forEach((id) => { consumibles[id] = Math.max(0, (consumibles[id] || 0) - 1); });
    const next = { ...save, consumibles, loadout: { ...save.loadout, consumibles: Array.from({ length: count }, (_, i) => slots[i] || null) } };
    return { next, runOptions: { amulet: save.amuletSelected, amulets: [save.amuletSelected, save.loadout.amulet2].filter(Boolean), consumibles: slots, challenge: save.loadout.challenge, save: next } };
  },
  handleEnd(runOptions, save, res, fecha) {
    const gain = Math.max(0, Math.round(res.coins));
    const base = runOptions?.save || save;
    const entry = { level: res.level, coins: gain, maxLevel: res.maxLevel, won: !!res.won, date: fecha };
    return { gain, next: { ...base, coins: base.coins + gain, maxLevel: Math.max(base.maxLevel, res.maxLevel), bestScore: Math.max(base.bestScore, gain), runs: base.runs + 1, log: [entry, ...(base.log || [])].slice(0, 8) } };
  },
  buyNodeAndSave(save, id) { const next = buyNode(save, id); return next !== save ? next : null; },
  selectAmulet(save, id) {
    if (!save.amuletsUnlocked.includes(id)) return null;
    const slots = [save.amuletSelected, save.loadout.amulet2 || null].slice(0, amuletSlots(save));
    const index = slots.indexOf(id);
    if (index >= 0) { slots[index] = null; } else { const free = slots.findIndex((s) => !s); if (free < 0) return null; slots[free] = id; }
    return { ...save, amuletSelected: slots[0], loadout: { ...save.loadout, amulet2: slots[1] || null } };
  },
  toggleConsumible(save, id) {
    const slots = Array.from({ length: slotCount(save) }, (_, i) => (save.loadout.consumibles || [])[i] || null);
    const index = slots.indexOf(id);
    if (index >= 0) { slots[index] = null; } else { const free = slots.findIndex((s) => !s); if (free < 0 || (save.consumibles[id] || 0) <= 0) return null; slots[free] = id; }
    return { ...save, loadout: { ...save.loadout, consumibles: slots } };
  },
  toggleRelic(save, id) {
    if (!(save.relics || []).includes(id)) return null;
    const equipped = save.loadout.relics || [];
    let next;
    if (equipped.includes(id)) { next = equipped.filter((r) => r !== id); } else { if (equipped.length >= CONFIG.relics.maxEquipped) return null; next = [...equipped, id]; }
    return { ...save, loadout: { ...save.loadout, relics: next } };
  },
  toggleChallenge(save) { return { ...save, loadout: { ...save.loadout, challenge: !save.loadout.challenge } }; },
  buyAmulet(save, id) {
    const price = CONFIG.unlocks.amulets[id];
    if (price === undefined || save.coins < price) return null;
    if (save.amuletsUnlocked.includes(id)) return null;
    return { ...save, coins: save.coins - price, amuletsUnlocked: [...save.amuletsUnlocked, id] };
  },
  buyConsumible(save, id) {
    const price = CONFIG.unlocks.consumibles[id];
    if (price === undefined || save.coins < price) return null;
    return { ...save, coins: save.coins - price, consumibles: { ...save.consumibles, [id]: (save.consumibles[id] || 0) + 1 } };
  },
  claimChest(save, index) {
    const slot = chestSlots(save)[index];
    if (!slot || save.maxLevel < slot.level) return null;
    const claimed = save.chestsClaimed || [];
    if (claimed.includes(index)) return null;
    const relic = pickRelic(save, 0.05 * statLevel(save, 'suerteCofre'));
    return { ...save, coins: save.coins + slot.coins, relics: relic ? [...(save.relics || []), relic.id] : save.relics || [], chestsClaimed: [...claimed, index] };
  },
};

/* Catálogo de aspectos de NEO: qué hay en cada parte, qué cuesta y qué combinaciones valen.
   look guarda una opción por parte. Los nombres están en skins_textos.js y los modelos, en modelos_datos.js. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const h = (hierba, more) => ({ ...(hierba && { hierba }), ...more });
  // cost: cosechas. tech: tecnología del árbol que lo da. needs: logro que lo da. Sin nada, es libre.
  // hex: color. model: pieza de modelos_datos.js. covers: tapa los ojos.
  const slots = {
    paint: [
      { id: 'cream', hex: '#f1e7ce' },
      ...[['red', '#d8604f'], ['blue', '#5a9bd0'], ['yellow', '#efc549'], ['violet', '#9a7fc4'], ['green', '#74b56a']].map(([id, hex]) => ({ id, hex, tech: 'paint' })),
      { id: 'graphite', hex: '#59646b', cost: h(20) }, { id: 'coral', hex: '#f08a76', cost: h(15, { zanahoria: 6 }) },
      { id: 'mint', hex: '#93dcc0', cost: h(15, { arbusto: 5 }) }, { id: 'navy', hex: '#34507f', cost: { arbusto: 8, maiz: 10 } },
      { id: 'pink', hex: '#ee9cc0', cost: { arbusto: 10, lechuga: 4 } }, { id: 'orange', hex: '#ee8a3a', cost: { zanahoria: 20 } },
      { id: 'lime', hex: '#b8dc5c', cost: { lechuga: 12 } }, { id: 'snow', hex: '#fbfaf4', cost: { maiz: 20, girasol: 2 } },
      { id: 'wine', hex: '#8e3550', cost: { arbusto: 20, calabaza: 5 } }, { id: 'night', hex: '#2f3040', cost: { cactus: 12, arbol: 8 } }
    ],
    trim: [
      { id: 'teal', hex: '#6FCBB2' }, { id: 'trimRed', hex: '#e0604f', cost: h(12) }, { id: 'trimGold', hex: '#f4c552', cost: { maiz: 15 } },
      { id: 'trimBlue', hex: '#58a6e8', cost: h(10, { arbusto: 4 }) }, { id: 'trimPink', hex: '#f486a8', cost: { arbusto: 8 } },
      { id: 'trimLime', hex: '#b9e35c', cost: { lechuga: 6 } }, { id: 'trimOrange', hex: '#f0893a', cost: { zanahoria: 10 } },
      { id: 'trimWhite', hex: '#f3f1e8', cost: { arbol: 5 } }, { id: 'trimBlack', hex: '#3a4245', cost: { arbol: 4, zanahoria: 4 } }
    ],
    finish: [
      { id: 'plain' }, { id: 'duo', cost: h(25, { zanahoria: 8 }) }, { id: 'camo', cost: { arbusto: 15, arbol: 6 } },
      { id: 'rust', cost: h(30, { maiz: 15 }) }, { id: 'hazard', cost: { maiz: 25, girasol: 3 } }, { id: 'chrome', cost: { cactus: 15, calabaza: 9 } },
      { id: 'champion', needs: 'streak7' }, { id: 'code', needs: 'matrix' }
    ],
    eyes: [
      { id: 'square', model: 'neo_ojo' }, { id: 'round', model: 'ojo_redondo', cost: h(8) }, { id: 'happy', model: 'ojo_feliz', cost: h(15) },
      { id: 'angry', model: 'ojo_enfado', cost: { zanahoria: 6 } }, { id: 'bar', model: 'ojo_barra', cost: { maiz: 10 } }, { id: 'cross', model: 'ojo_equis', cost: { arbusto: 6 } },
      { id: 'heart', model: 'ojo_corazon', cost: { arbusto: 10, lechuga: 4 } }, { id: 'star', model: 'ojo_lucero', cost: { girasol: 4 } }
    ],
    glow: [
      { id: 'glowTeal', hex: '#A5F3DF' }, { id: 'glowAmber', hex: '#FFCF5C', cost: h(12) }, { id: 'glowRed', hex: '#FF6A55', cost: { zanahoria: 6 } },
      { id: 'glowPink', hex: '#FF9BD0', cost: { arbusto: 5 } }, { id: 'glowGreen', hex: '#9BFF7A', cost: { lechuga: 4 } }, { id: 'glowBlue', hex: '#6FC4FF', cost: { maiz: 8 } }, { id: 'glowWhite', hex: '#FFFFFF', cost: { girasol: 2 } }
    ],
    head: [
      { id: 'visor', model: 'neo_cabeza' }, { id: 'monitor', model: 'cabeza_monitor', cost: h(40, { maiz: 20 }) },
      { id: 'dome', model: 'cabeza_domo', cost: { arbol: 12, lechuga: 8 } }, { id: 'lantern', model: 'cabeza_farol', cost: { calabaza: 27 } }
    ],
    base: [
      { id: 'tracks', model: 'neo_base' }, { id: 'wheels', model: 'base_tractor', cost: { maiz: 40, arbol: 10 } }, { id: 'ball', model: 'base_esfera', cost: { cactus: 20, girasol: 5 } }
    ],
    hat: [
      { id: 'noHat' }, ...['straw', 'cap', 'crown', 'wizard'].map((id, i) => ({ id, model: 'gorro_' + (i + 1), tech: 'hats' })),
      { id: 'beanie', model: 'gorro_lana', cost: h(18) }, { id: 'hardhat', model: 'gorro_obra', cost: h(15, { zanahoria: 8 }) }, { id: 'sprout', model: 'gorro_brote', cost: h(10, { arbusto: 5 }) },
      { id: 'headphones', model: 'gorro_auriculares', cost: { maiz: 18, zanahoria: 6 } }, { id: 'propeller', model: 'gorro_helice', cost: { zanahoria: 10, lechuga: 6 } }, { id: 'chef', model: 'gorro_chef', cost: { zanahoria: 12, lechuga: 8 } },
      { id: 'cowboy', model: 'gorro_vaquero', cost: { maiz: 25, cactus: 6 } }, { id: 'bloom', model: 'gorro_flores', cost: { arbusto: 10, girasol: 3 } }, { id: 'pirate', model: 'gorro_pirata', cost: { arbol: 10, tesoro: 1 } },
      { id: 'tophat', model: 'gorro_chistera', cost: { arbol: 14, girasol: 4 } }, { id: 'viking', model: 'gorro_vikingo', cost: { calabaza: 9, arbol: 12 } }, { id: 'halo', model: 'gorro_aureola', cost: { girasol: 10, cactus: 15 } },
      { id: 'mortarboard', model: 'gorro_birrete', needs: 'campaign' }
    ],
    face: [
      { id: 'noFace' }, { id: 'glasses', model: 'cara_sol', covers: true, cost: { arbusto: 5, zanahoria: 8 } }, { id: 'roundGlasses', model: 'cara_redondas', cost: h(12, { maiz: 6 }) }, { id: 'mustache', model: 'cara_bigote', cost: h(20) },
      { id: 'patch', model: 'cara_parche', cost: { arbusto: 8 } }, { id: 'monocle', model: 'cara_monoculo', cost: { maiz: 15, arbol: 4 } }, { id: 'pixel', model: 'cara_pixel', covers: true, cost: { zanahoria: 15, lechuga: 5 } },
      { id: 'goggles', model: 'cara_aviador', covers: true, cost: { arbol: 8, girasol: 2 } }, { id: 'mask', model: 'cara_antifaz', cost: { arbusto: 15, calabaza: 4 } }, { id: 'laser', model: 'cara_laser', covers: true, cost: { cactus: 12, tesoro: 1 } }
    ],
    neck: [
      { id: 'noNeck' }, { id: 'scarf', model: 'cuello_bufanda', cost: { hierba: 12 } }, { id: 'bandana', model: 'cuello_panuelo', cost: h(10, { zanahoria: 5 }) }, { id: 'bowtie', model: 'cuello_pajarita', cost: { arbusto: 6, maiz: 6 } },
      { id: 'tie', model: 'cuello_corbata', cost: { maiz: 15 } }, { id: 'cowbell', model: 'cuello_cencerro', cost: h(25, { lechuga: 4 }) }, { id: 'lei', model: 'cuello_collar', cost: { arbusto: 12, girasol: 3 } }, { id: 'medal', model: 'cuello_medalla', needs: 'stars30' }
    ],
    // La espalda lleva la bandera, otra cosa o nada.
    back: [
      { id: 'flag' }, { id: 'noBack' }, { id: 'backpack', model: 'espalda_mochila', cost: h(30, { arbol: 5 }) }, { id: 'basket', model: 'espalda_cesta', cost: { zanahoria: 18, lechuga: 6 } },
      { id: 'cape', model: 'espalda_capa', cost: { arbusto: 18, girasol: 3 } }, { id: 'solar', model: 'espalda_solar', cost: { girasol: 8, arbol: 8 } }, { id: 'jetpack', model: 'espalda_propulsor', cost: { calabaza: 18, zanahoria: 15 } }, { id: 'wings', model: 'espalda_alas', cost: { cactus: 25, calabaza: 9 } }
    ],
    pet: [
      { id: 'noPet' }, { id: 'chick', model: 'pollito', cost: { maiz: 20, zanahoria: 5 } }, { id: 'petHen', model: 'gallina', cost: h(20, { maiz: 25 }) }, { id: 'petBee', model: 'abeja', cost: { girasol: 6 } }, { id: 'petSheep', model: 'oveja', cost: h(50, { lechuga: 10 }) }
    ]
  };
  const byId = {}, slotOf = {};
  for (const [slot, list] of Object.entries(slots)) for (const o of list) { byId[o.id] = o; slotOf[o.id] = slot; }
  const find = (slot, id) => typeof id === 'string' && Object.hasOwn(slotOf, id) && slotOf[id] === slot ? byId[id] : slots[slot][0];
  // Un aspecto completo y válido. Lo que no existe, o no se puede llevar según can(opción), pasa a lo de serie.
  function clean(raw, can = () => true) {
    const data = raw !== null && typeof raw === 'object' ? raw : { paint: raw };
    const look = {};
    for (const slot of Object.keys(slots)) {
      // Hasta diciembre de 2026 solo se guardaba el número del color.
      const id = slot === 'paint' && Number.isInteger(data.paint) ? slots.paint[data.paint < 6 ? data.paint : 0]?.id : data[slot];
      const o = find(slot, id);
      look[slot] = can(o) ? o.id : slots[slot][0].id;
    }
    return look;
  }
  // Partida anterior: color, sombrero, prendas puestas y traje de campeón por separado.
  const old = data => ({ paint: data.paint, hat: slots.hat[Number.isInteger(data.hat) && data.hat > 0 && data.hat < 5 ? data.hat : 0].id, finish: data.coded === true && Array.isArray(data.achievements) && data.achievements.includes('matrix') ? 'code' : data.yard?.skin === true ? 'champion' : 'plain',
    ...Object.fromEntries(['scarf', 'glasses', 'chick'].filter(id => Array.isArray(data.yard?.placed) && data.yard.placed.includes(id)).map(id => [slotOf[id], id])) });
  const goods = Object.values(slots).flat().filter(o => o.cost).map(o => ({ id: o.id, group: 'neo', icon: '', cost: o.cost }));
  root.Skins = { slots, byId, slotOf, find, clean, old, goods };
  if (isNode) module.exports = root.Skins;
})(typeof window !== 'undefined' ? window : globalThis);

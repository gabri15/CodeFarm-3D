/* Textos de la interfaz de granja a pantalla completa, en los cuatro idiomas. Se suman a los de src/i18n/. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  if (isNode) require('./i18n.js');
  const nuevos = {
    es: {
      loading: 'Cargando la granja…', treeShort: 'Árbol', menu: 'Menú', plan: 'Plano: un icono por casilla', editorHeight: 'Alto del editor', sound: 'Sonido', showGoal: 'Ver en la granja', have: 'Punto de partida',
      manual: { title: 'Manual del jardinero', intro: 'Cómo es cada planta y qué necesita. Las de esta misión salen primero.', open: 'Manual', here: 'En esta misión', grows: 'Madura en {0} ciclos', soil: 'Necesita tierra arada', lawn: 'Crece en césped o en tierra', wild: 'Sale sola en el césped', gives: 'Da {0}', rots: 'Madura, aguanta {0} ciclos', keeps: 'Madura, no se estropea', risky: 'Puede pudrirse al madurar', locked: 'Se desbloquea con «{0}»', care: 'Cuidados', left: 'ciclos que aguanta: {0}', cares: { regar: 'Adelanta el crecimiento dos ciclos. Hay plantas sedientas que sin agua no crecen nada.', abonar: 'Hace que la planta dé el doble. Solo funciona mientras crece, y una vez por planta.', podrida: 'Una planta podrida no da nada. Quítala con `recolectar()` o siembra encima.' }, tips: { hierba: 'No hay que sembrarla: vuelve a brotar en el césped cada vez que recoges.', arbusto: 'La más fácil para empezar: no necesita arar y no se estropea.', zanahoria: 'Tarda un poco más que el maíz. A veces la encontrarás sedienta: riégala.', maiz: 'Rápido y sin sorpresas. Con abono sale muy rentable.', lechuga: '¡La única que caduca! No esperes de más: comprueba `puede_recolectar()` y recógela en cuanto esté. En la misión 11 hace calor y aguanta solo 14 ciclos.', arbol: 'Los árboles pegados se quitan la luz y crecen mucho más despacio. Plántalos en damero.', calabaza: 'Una de cada cuatro se pudre justo al madurar. Si un cuadrado entero madura sano, se fusiona en una gigante: una de 3×3 da 27 en vez de 9.', girasol: 'Cada uno tiene entre 7 y 15 pétalos. Cuéntalos con `medir()` sin gastar ciclos.', cactus: 'Los hay de distintos tamaños. Si una fila está ordenada de menor a mayor hacia el este, al recoger uno caen todos y dan mucho más: 6 cactus dan 36.' } },
     
      showLog: 'Ver salida', hideLog: 'Ocultar salida', errorLine: 'Error en la línea {0}', errorPlain: 'Error', runKeys: 'Ejecutar (Ctrl + Intro)', treeHelp: 'Árbol de progreso. PI: puntos de investigación', campaignHelp: 'Campaña y reto diario',
      soundOn: 'Todo', soundEffects: 'Solo efectos', soundOff: 'Silencio', undoRestore: 'Recuperar lo que había',
      starSolved: 'Resuelta', cycles: '{0} / {1} ciclos', codeLines: '{0} / {1} líneas', starSolvedHelp: 'Estrella por resolver la misión', starFastHelp: 'Estrella por la rapidez: {0} ciclos como mucho', starShortHelp: 'Estrella por la brevedad: {0} líneas como mucho',
      tilled: 'Tierra arada', lawn: 'Césped', rottenPlant: 'Planta podrida', treePlant: 'Árbol', canPick: 'se puede recoger', thirsty: 'sin agua, no crece', growing: 'crece: {0} de {1}',
      treeIntro: 'Resolver una misión da 5 puntos de investigación (PI), que pagan lo que piden las siguientes. Cada estrella más da 1, para las mejoras.',
      treeFull: 'Árbol completo', techOwned: 'Investigada', techExtra: 'Mejora opcional: ninguna misión la pide.', techFor: 'La estrena la misión {0}, «{1}».', techSaved: 'Se guardan {0} para lo que piden las próximas misiones. Consigue más estrellas para pagarla.',
      goals: {
        hello: 'Recoge esta', walk: 'Recoge estas 4', loop: 'Recoge las 6 de esta fila', meadow: 'Recoge las 16', seeds: 'Siembra y recoge 5 arbustos', till: 'Ara, siembra y recoge 5', ripe: 'Recoge solo las 13 maduras', water: 'Riega y recoge estas 6',
        diagonal: 'Siembra solo la diagonal', count: 'Recoge 10 y para', until: 'Espera y recoge las 5', chess: 'Consigue 24 de madera', function: 'Recoge las 36', params: '6 de maíz y 6 zanahorias', types: 'Maíz y zanahorias, sin tocar las lechugas', list: '2 de maíz, 2 zanahorias y 2 lechugas',
        giant: 'Haz una calabaza de 3 × 3', compost: 'Saca 12 de solo 6 plantas', champion: 'Encuentra el más grande', gps: 'Recoge estas 10', order: 'Recógelos de mayor a menor', sort: 'Ordénalos y recógelos', corridor: 'Llega al tesoro', maze: 'Llega al tesoro', master: '8 de maíz, 8 zanahorias, 8 lechugas y 4 calabazas'
      }
    },
    en: {
      loading: 'Loading the farm…', treeShort: 'Tree', menu: 'Menu', plan: 'Map: one icon per tile', editorHeight: 'Editor height', sound: 'Sound', showGoal: 'Show on the farm', have: 'Starting point',
      manual: { title: 'Gardener’s handbook', intro: 'What each plant is like and what it needs. The ones in this mission come first.', open: 'Handbook', here: 'In this mission', grows: 'Ripens in {0} cycles', soil: 'Needs tilled soil', lawn: 'Grows on grass or soil', wild: 'Grows wild on the grass', gives: 'Yields {0}', rots: 'Once ripe, lasts {0} cycles', keeps: 'Once ripe, never spoils', risky: 'May rot as it ripens', locked: 'Unlocked with “{0}”', care: 'Plant care', left: 'cycles it will last: {0}', cares: { regar: 'Moves growth two cycles ahead. Some thirsty plants do not grow at all without water.', abonar: 'Makes the plant yield double. It only works while it grows, once per plant.', podrida: 'A rotten plant yields nothing. Clear it with `harvest()` or plant over it.' }, tips: { hierba: 'No need to plant it: it sprouts again on the grass every time you harvest.', arbusto: 'The easiest one to start with: no tilling, and it never spoils.', zanahoria: 'Takes a little longer than corn. You will sometimes find it thirsty: water it.', maiz: 'Quick and no surprises. Very profitable with fertilizer.', lechuga: 'The only one with a use-by date! Do not wait too long: check `can_harvest()` and pick it as soon as it is ready. In mission 11 it is hot and it only lasts 14 cycles.', arbol: 'Trees side by side block each other’s light and grow much more slowly. Plant them like a chessboard.', calabaza: 'One in four rots just as it ripens. If a whole square ripens healthy, it merges into a giant: a 3×3 yields 27 instead of 9.', girasol: 'Each one has between 7 and 15 petals. Count them with `measure()` without spending cycles.', cactus: 'They come in different sizes. If a row is sorted from smallest to largest towards the east, harvesting one brings them all and they yield far more: 6 cacti give 36.' } },
     
      showLog: 'Show output', hideLog: 'Hide output', errorLine: 'Error on line {0}', errorPlain: 'Error', runKeys: 'Run (Ctrl + Enter)', treeHelp: 'Progress tree. RP: research points', campaignHelp: 'Campaign and daily challenge',
      soundOn: 'All', soundEffects: 'Effects only', soundOff: 'Muted', undoRestore: 'Bring back what I had',
      starSolved: 'Solved', cycles: '{0} / {1} cycles', codeLines: '{0} / {1} lines', starSolvedHelp: 'Star for solving the mission', starFastHelp: 'Star for speed: {0} cycles at most', starShortHelp: 'Star for short code: {0} lines at most',
      tilled: 'Tilled soil', lawn: 'Grass', rottenPlant: 'Rotten plant', treePlant: 'tree', canPick: 'ready to harvest', thirsty: 'no water, not growing', growing: 'growing: {0} of {1}',
      treeIntro: 'Solving a mission gives 5 research points (RP), which pay for what the next ones need. Each extra star gives 1, for upgrades.',
      treeFull: 'Tree complete', techOwned: 'Researched', techExtra: 'Optional upgrade: no mission needs it.', techFor: 'First used in mission {0}, “{1}”.', techSaved: '{0} are kept for what the next missions need. Earn more stars to pay for it.',
      goals: {
        hello: 'Harvest this one', walk: 'Harvest these 4', loop: 'Harvest all 6 in this row', meadow: 'Harvest all 16', seeds: 'Plant and harvest 5 bushes', till: 'Till, plant and harvest 5', ripe: 'Harvest only the 13 ripe ones', water: 'Water and harvest these 6',
        diagonal: 'Plant only the diagonal', count: 'Harvest 10 and stop', until: 'Wait and harvest all 5', chess: 'Get 24 wood', function: 'Harvest all 36', params: '6 corn and 6 carrots', types: 'Corn and carrots, leave the lettuce', list: '2 corn, 2 carrots and 2 lettuces',
        giant: 'Grow a 3 × 3 pumpkin', compost: 'Get 12 from just 6 plants', champion: 'Find the biggest one', gps: 'Harvest these 10', order: 'Harvest from biggest to smallest', sort: 'Sort them and harvest', corridor: 'Reach the treasure', maze: 'Reach the treasure', master: '8 corn, 8 carrots, 8 lettuces and 4 pumpkins'
      }
    },
    fr: {
      loading: 'Chargement de la ferme…', treeShort: 'Arbre', menu: 'Menu', plan: 'Plan : une icône par case', editorHeight: 'Hauteur de l’éditeur', sound: 'Son', showGoal: 'Voir sur la ferme', have: 'Point de départ',
      manual: { title: 'Manuel du jardinier', intro: 'Comment est chaque plante et ce qu’il lui faut. Celles de cette mission viennent en premier.', open: 'Manuel', here: 'Dans cette mission', grows: 'Mûrit en {0} cycles', soil: 'A besoin de terre labourée', lawn: 'Pousse sur l’herbe ou la terre', wild: 'Pousse seule sur la pelouse', gives: 'Donne {0}', rots: 'Mûre, tient {0} cycles', keeps: 'Mûre, ne s’abîme pas', risky: 'Peut pourrir en mûrissant', locked: 'Se débloque avec « {0} »', care: 'Soins', left: 'cycles qu’elle peut tenir : {0}', cares: { regar: 'Avance la croissance de deux cycles. Certaines plantes assoiffées ne poussent pas du tout sans eau.', abonar: 'Fait donner le double à la plante. Cela ne marche que pendant la croissance, une fois par plante.', podrida: 'Une plante pourrie ne donne rien. Enlève-la avec `harvest()` ou plante par-dessus.' }, tips: { hierba: 'Inutile de la planter : elle repousse sur la pelouse après chaque récolte.', arbusto: 'Le plus facile pour commencer : pas besoin de labourer et il ne s’abîme pas.', zanahoria: 'Un peu plus lente que le maïs. Tu la trouveras parfois assoiffée : arrose-la.', maiz: 'Rapide et sans surprise. Très rentable avec de l’engrais.', lechuga: 'La seule qui se périme ! N’attends pas trop : vérifie `can_harvest()` et récolte-la dès qu’elle est prête. Dans la mission 11, il fait chaud et elle ne tient que 14 cycles.', arbol: 'Les arbres collés se cachent la lumière et poussent bien plus lentement. Plante-les en damier.', calabaza: 'Une sur quatre pourrit juste en mûrissant. Si un carré entier mûrit sain, il fusionne en une géante : une 3×3 donne 27 au lieu de 9.', girasol: 'Chacun a entre 7 et 15 pétales. Compte-les avec `measure()` sans dépenser de cycles.', cactus: 'Il y en a de plusieurs tailles. Si une rangée est triée du plus petit au plus grand vers l’est, en récolter un les fait tous venir et ils donnent bien plus : 6 cactus donnent 36.' } },
     
      showLog: 'Voir la sortie', hideLog: 'Masquer la sortie', errorLine: 'Erreur à la ligne {0}', errorPlain: 'Erreur', runKeys: 'Exécuter (Ctrl + Entrée)', treeHelp: 'Arbre de progression. PR : points de recherche', campaignHelp: 'Campagne et défi du jour',
      soundOn: 'Tout', soundEffects: 'Effets seulement', soundOff: 'Muet', undoRestore: 'Récupérer ce que j’avais',
      starSolved: 'Résolue', cycles: '{0} / {1} cycles', codeLines: '{0} / {1} lignes', starSolvedHelp: 'Étoile pour avoir résolu la mission', starFastHelp: 'Étoile de rapidité : {0} cycles au plus', starShortHelp: 'Étoile de concision : {0} lignes au plus',
      tilled: 'Terre labourée', lawn: 'Pelouse', rottenPlant: 'Plante pourrie', treePlant: 'arbre', canPick: 'prête à récolter', thirsty: 'sans eau, elle ne pousse pas', growing: 'pousse : {0} sur {1}',
      treeIntro: 'Résoudre une mission donne 5 points de recherche (PR), qui paient ce que demandent les suivantes. Chaque étoile de plus en donne 1, pour les améliorations.',
      treeFull: 'Arbre complet', techOwned: 'Déjà recherchée', techExtra: 'Amélioration facultative : aucune mission ne la demande.', techFor: 'Sert à partir de la mission {0}, « {1} ».', techSaved: '{0} sont gardés pour ce que demandent les prochaines missions. Gagne plus d’étoiles pour la payer.',
      goals: {
        hello: 'Récolte celle-ci', walk: 'Récolte ces 4 plantes', loop: 'Récolte les 6 de cette rangée', meadow: 'Récolte les 16', seeds: 'Plante et récolte 5 buissons', till: 'Laboure, plante et récolte 5 carottes', ripe: 'Récolte seulement les 13 mûres', water: 'Arrose et récolte ces 6 carottes',
        diagonal: 'Plante seulement la diagonale', count: 'Récolte 10 épis et arrête-toi', until: 'Attends et récolte les 5', chess: 'Obtiens 24 de bois', function: 'Récolte les 36', params: '6 maïs et 6 carottes', types: 'Maïs et carottes, sans toucher aux laitues', list: '2 maïs, 2 carottes et 2 laitues',
        giant: 'Fais une citrouille de 3 × 3', compost: 'Obtiens 12 épis avec 6 plantes', champion: 'Trouve le plus grand', gps: 'Récolte ces 10 plantes', order: 'Récolte du plus grand au plus petit', sort: 'Trie-les et récolte', corridor: 'Atteins le trésor', maze: 'Atteins le trésor', master: '8 maïs, 8 carottes, 8 laitues et 4 citrouilles'
      }
    },
    pt: {
      loading: 'A carregar a quinta…', treeShort: 'Árvore', menu: 'Menu', plan: 'Planta: um ícone por casa', editorHeight: 'Altura do editor', sound: 'Som', showGoal: 'Ver na quinta', have: 'Ponto de partida',
      manual: { title: 'Manual do jardineiro', intro: 'Como é cada planta e do que precisa. As desta missão aparecem primeiro.', open: 'Manual', here: 'Nesta missão', grows: 'Amadurece em {0} turnos', soil: 'Precisa de terra lavrada', lawn: 'Cresce na relva ou na terra', wild: 'Nasce sozinha na relva', gives: 'Dá {0}', rots: 'Madura, aguenta {0} turnos', keeps: 'Madura, não se estraga', risky: 'Pode apodrecer ao amadurecer', locked: 'Desbloqueia-se com «{0}»', care: 'Cuidados', left: 'turnos que aguenta: {0}', cares: { regar: 'Adianta o crescimento dois turnos. Há plantas com sede que sem água não crescem nada.', abonar: 'Faz a planta dar o dobro. Só funciona enquanto cresce, e uma vez por planta.', podrida: 'Uma planta podre não dá nada. Tira-a com `harvest()` ou semeia por cima.' }, tips: { hierba: 'Não é preciso semeá-la: volta a nascer na relva sempre que colhes.', arbusto: 'O mais fácil para começar: não precisa de lavrar e não se estraga.', zanahoria: 'Demora um pouco mais do que o milho. Às vezes vais encontrá-la com sede: rega-a.', maiz: 'Rápido e sem surpresas. Com adubo é muito rentável.', lechuga: 'A única que passa do prazo! Não esperes demasiado: verifica `can_harvest()` e colhe-a assim que estiver pronta. Na missão 11 está calor e só aguenta 14 turnos.', arbol: 'As árvores encostadas tiram luz umas às outras e crescem muito mais devagar. Planta-as em xadrez.', calabaza: 'Uma em cada quatro apodrece mesmo ao amadurecer. Se um quadrado inteiro amadurecer são, funde-se numa gigante: uma de 3×3 dá 27 em vez de 9.', girasol: 'Cada um tem entre 7 e 15 pétalas. Conta-as com `measure()` sem gastar turnos.', cactus: 'Há-os de vários tamanhos. Se uma fila estiver ordenada do menor para o maior em direção a este, ao colheres um vêm todos e dão muito mais: 6 catos dão 36.' } },
     
      showLog: 'Ver saída', hideLog: 'Ocultar saída', errorLine: 'Erro na linha {0}', errorPlain: 'Erro', runKeys: 'Executar (Ctrl + Enter)', treeHelp: 'Árvore de progresso. PI: pontos de investigação', campaignHelp: 'Campanha e desafio diário',
      soundOn: 'Tudo', soundEffects: 'Só efeitos', soundOff: 'Silêncio', undoRestore: 'Recuperar o que tinha',
      starSolved: 'Resolvida', cycles: '{0} / {1} turnos', codeLines: '{0} / {1} linhas', starSolvedHelp: 'Estrela por resolver a missão', starFastHelp: 'Estrela pela rapidez: {0} turnos no máximo', starShortHelp: 'Estrela pela brevidade: {0} linhas no máximo',
      tilled: 'Terra lavrada', lawn: 'Relva', rottenPlant: 'Planta podre', treePlant: 'árvore', canPick: 'pronta a colher', thirsty: 'sem água, não cresce', growing: 'cresce: {0} de {1}',
      treeIntro: 'Resolver uma missão dá 5 pontos de investigação (PI), que pagam o que as seguintes pedem. Cada estrela a mais dá 1, para as melhorias.',
      treeFull: 'Árvore completa', techOwned: 'Investigada', techExtra: 'Melhoria opcional: nenhuma missão a pede.', techFor: 'Estreia-se na missão {0}, «{1}».', techSaved: 'Guardam-se {0} para o que pedem as próximas missões. Consegue mais estrelas para a pagares.',
      goals: {
        hello: 'Colhe esta', walk: 'Colhe estas 4', loop: 'Colhe as 6 desta fila', meadow: 'Colhe as 16', seeds: 'Semeia e colhe 5 arbustos', till: 'Lavra, semeia e colhe 5', ripe: 'Colhe só as 13 maduras', water: 'Rega e colhe estas 6',
        diagonal: 'Semeia só a diagonal', count: 'Colhe 10 e para', until: 'Espera e colhe as 5', chess: 'Consegue 24 de madeira', function: 'Colhe as 36', params: '6 de milho e 6 cenouras', types: 'Milho e cenouras, sem tocar nas alfaces', list: '2 de milho, 2 cenouras e 2 alfaces',
        giant: 'Faz uma abóbora de 3 × 3', compost: 'Tira 12 de só 6 plantas', champion: 'Encontra o maior', gps: 'Colhe estas 10', order: 'Colhe do maior para o menor', sort: 'Ordena-os e colhe', corridor: 'Chega ao tesouro', maze: 'Chega ao tesouro', master: '8 de milho, 8 cenouras, 8 alfaces e 4 abóboras'
      }
    }
  };
  for (const [idioma, textos] of Object.entries(nuevos)) Object.assign(root.Locales[idioma].ui, textos);

  // El español usa además un tono más directo.
  const { es } = root.Locales;
  Object.assign(es.ui, {
    explain: 'Explicación', hint: 'Pista', hintMore: 'Otra pista', restore: 'Código inicial', clear: 'Vaciar salida',
    starDone: 'Resuelta', starFast: '{0} ciclos', starShort: '{0} líneas', achievement: 'Logro',
    missionDone: 'Misión {0} resuelta', learned: 'La idea', next: 'Siguiente misión', retry: 'Cambia el programa y ejecuta otra vez.',
    finished: 'Objetivo incompleto', done: 'Objetivo cumplido', paused: 'En pausa', running: 'En marcha', ready: 'Listo',
    connected: 'Listo. Aquí aparece lo que hace el robot.', logDone: 'Fin del programa.', dailyPlay: 'Jugar el reto de hoy', improve: 'Se puede mejorar:'
  });
  Object.assign(es.neo, {
    hello: ['Listo.'], go: ['En marcha.'], empty: ['No hay instrucciones.'], error: ['Hay un error en el código.'], fail: ['Aquí no se puede.'], bump: ['Hay un muro.'],
    rot: ['Esta se ha podrido.'], harvest: ['Recogida.'], giant: ['Calabaza gigante.'], treasure: ['Tesoro encontrado.'], win: ['Objetivo cumplido.'], finish: ['Terminado. Falta parte del objetivo.'],
    buy: ['Colocado.'], flag: ['Bandera nueva.'], bored: ['Sigo aquí.'], wake: ['Listo.'], champion: ['Siete días seguidos.']
  });
  Object.assign(es.missions.hello, {
    title: 'La primera instrucción',
    steps: ['Escribe recolectar() y ejecuta el programa.'],
    story: 'NEO es el robot de la granja. Hace exactamente lo que diga tu código, ni más ni menos.',
    concept: '`recolectar()` es una función: le dice a NEO qué hacer. No olvides los paréntesis del final.',
    learned: 'Un programa es una lista de instrucciones. Este tiene una.'
  });
  Object.assign(es.missions.walk, {
    title: 'Una detrás de otra',
    story: 'La hierba de esta fila está lista. NEO tiene que ir casilla por casilla.',
    steps: ['Recoge la hierba de la casilla.', 'Muévete a la siguiente con `mover(Este)`.', 'Repite hasta recoger las cuatro.'],
    learned: 'Las instrucciones se ejecutan en orden. Si cambias el orden, cambia el resultado.'
  });
  if (isNode) module.exports = nuevos;
})(typeof window !== 'undefined' ? window : globalThis);

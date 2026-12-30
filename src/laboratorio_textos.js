/* Textos de El Laboratorio en los cuatro idiomas. Se suman a los de src/i18n/.
   Cada reto: topic (lo que conviene saber), idea y steps (qué pasa y qué reglas hay, sin decir cómo se resuelve),
   hints (de una pregunta a la idea) y learned (se lee al superarlo). */
(function (root) {
  const isNode = typeof module !== 'undefined';
  if (isNode) require('./textos.js');
  const textos = {
    es: {
      signature: { color: 'color', from: 'desde', to: 'hasta', tower: 'torre' },
      ui: {
        lab: 'El Laboratorio', labIntro: 'Retos de algoritmos. Elige el que quieras, sin orden.', labKnow: 'Conviene saber: {0}', labRules: 'Las reglas', labCode: 'Tu programa', labDone: 'Reto superado',
        labCheck: 'Aquí funciona. Probándolo en otras {0} parcelas…', labFailed: 'Funciona aquí, pero no siempre', labFailedText: 'Tu programa resuelve esta parcela y falla en otra distinta. Tiene que servir para cualquiera.', labSee: 'Ver la parcela que falla',
        labRecord: 'Tus marcas', labTicks: '{0} ciclos', labSteps: '{0} pasos de cálculo', labLines: '{0} líneas', labOther: 'Compara: otra forma de resolverlo'
      },
      error: { labOnly: 'ese comando solo existe en El Laboratorio', notHere: '{0}() no se usa en este reto', markColor: 'El color va de 0 a 4 (0 borra la marca)', tower: 'Las torres son 0, 1 y 2' },
      log: { pass: 'Cactus {0}: de la torre {1} a la {2}', tooBig: 'No cabe: debajo hay un cactus más pequeño', noPass: 'No hay ningún cactus que mover' },
      help: {
        marcar: 'Pinta la casilla (x, y) para ver lo que piensa tu programa. Colores: 1 amarillo, 2 verde, 3 rojo, 4 azul; 0 borra. No gasta ciclos.',
        coste: 'Ciclos que cuesta entrar en la casilla (x, y). No gasta ciclos.',
        pasar: 'Mueve el último cactus de una torre a otra. Gasta 1 ciclo.',
        torre: 'Lista con los tamaños de la torre 0, 1 o 2, desde la base. No gasta ciclos.'
      },
      lab: {
        towers: {
          title: 'Las torres revueltas', topic: 'funciones y listas', goal: 'Cactus en su sitio',
          idea: 'Alguien ha repartido cinco cactus entre tres torres. Hay que apilarlos todos en la torre 2 con el mínimo de movimientos posible.',
          steps: ['`pasar(0, 2)` mueve el último cactus de la torre 0 a la 2. Las torres 0, 1 y 2 están en las columnas 0, 2 y 4.', 'Un cactus nunca puede quedar encima de otro más pequeño.', 'Cada parcela empieza con un reparto distinto.'],
          hints: ['¿Qué cactus tiene que colocarse antes que ningún otro? ¿Dónde deben estar los demás en ese momento?', 'Mover el cactus grande exige apartar antes todos los menores en la tercera torre. Eso es el mismo problema con un cactus menos.', 'Si el cactus grande ya está en su destino, no hay que tocarlo: queda el mismo problema con los demás. Y el número de la torre que sobra es 3 menos las otras dos.'],
          learned: 'Has usado recursión: una función que resuelve un problema grande llamándose a sí misma con uno más pequeño. Así se recorren las carpetas de un ordenador o se analiza el código de un programa.'
        },
        queens: {
          title: 'Las nueve reinas', topic: 'funciones, listas y condicionales', goal: 'Arbustos sin conflicto', rule: 'Dos arbustos comparten fila, columna o diagonal, o falta uno de los que ya estaban.',
          idea: 'Estos arbustos son como las reinas del ajedrez: no soportan ver a otro en su fila, en su columna ni en sus diagonales. Coloca nueve en la parcela de 9 × 9.',
          steps: ['Ya hay dos plantados y no se pueden quitar.', 'Aquí los bordes no conectan las diagonales.', 'Cada parcela trae otros dos arbustos: aprenderse una solución no sirve.'],
          hints: ['¿Cuántos arbustos puede haber en cada fila? Decide todo en la memoria antes de sembrar nada.', '¿Qué haces si llegas a una fila en la que no cabe ninguno? El error está en una decisión anterior.', 'Prueba una columna, sigue con la fila siguiente y, si más adelante no hay salida, quítala y prueba otra. `marcar()` te deja verlo.'],
          learned: 'Has usado vuelta atrás (backtracking): probar, avanzar y deshacer cuando no hay salida, sin perder tiempo en lo que ya se sabe que falla. Así se resuelven sudokus, horarios y turnos.'
        },
        mud: {
          title: 'Barro hasta las ruedas', topic: 'diccionarios o listas y bucles while', goal: 'Tesoro',
          idea: 'Ha llovido y cada casilla cuesta lo que marca su número. El tesoro está en la esquina, pero solo vale el camino más barato, que casi nunca es el más corto.',
          steps: ['Entrar en una casilla gasta tantos ciclos como su número.', '`coste(x, y)` te dice el número de cualquier casilla, y `medir()`, dónde está el tesoro.', 'A veces conviene dar un rodeo, e incluso retroceder.'],
          hints: ['Calcula el camino antes de moverte: pensar no gasta ciclos. ¿Qué apuntarías de cada casilla?', 'Apunta lo más barato que cuesta llegar a cada casilla. Si aparece otra forma más barata, corrígelo.', '¿Qué casilla miras después? Si eliges siempre la más barata de las que faltan, su precio ya no puede mejorar.'],
          learned: 'Has programado el algoritmo de Dijkstra, de 1959: explorar siempre primero lo más barato. Los navegadores calculan sus rutas con variantes de esta idea.'
        }
      }
    },
    en: {
      signature: { color: 'colour', from: 'from', to: 'to', tower: 'tower' },
      ui: {
        lab: 'The Lab', labIntro: 'Algorithm challenges. Pick any one, in any order.', labKnow: 'Good to know: {0}', labRules: 'The rules', labCode: 'Your program', labDone: 'Challenge solved',
        labCheck: 'It works here. Trying it on {0} other fields…', labFailed: 'It works here, but not always', labFailedText: 'Your program solves this field and fails on a different one. It has to work on any field.', labSee: 'See the field that fails',
        labRecord: 'Your records', labTicks: '{0} cycles', labSteps: '{0} computing steps', labLines: '{0} lines', labOther: 'Compare: another way to solve it'
      },
      error: { labOnly: 'that command only exists in The Lab', notHere: '{0}() is not used in this challenge', markColor: 'The colour goes from 0 to 4 (0 clears the mark)', tower: 'The towers are 0, 1 and 2' },
      log: { pass: 'Cactus {0}: from tower {1} to tower {2}', tooBig: 'It does not fit: there is a smaller cactus below', noPass: 'There is no cactus to move' },
      help: {
        marcar: 'Paints tile (x, y) so you can see what your program is thinking. Colours: 1 yellow, 2 green, 3 red, 4 blue; 0 clears. Uses no cycles.',
        coste: 'Cycles it costs to enter tile (x, y). Uses no cycles.',
        pasar: 'Moves the last cactus from one tower to another. Uses 1 cycle.',
        torre: 'List with the sizes in tower 0, 1 or 2, from the base. Uses no cycles.'
      },
      lab: {
        towers: {
          title: 'The jumbled towers', topic: 'functions and lists', goal: 'Cacti in place',
          idea: 'Someone has spread five cacti across three towers. Stack them all on tower 2 with the fewest possible moves.',
          steps: ['`transfer(0, 2)` moves the last cactus from tower 0 to tower 2. Towers 0, 1 and 2 stand in columns 0, 2 and 4.', 'A cactus can never sit on top of a smaller one.', 'Every field starts with a different arrangement.'],
          hints: ['Which cactus has to be placed before any other? Where must the rest be at that moment?', 'Moving the big cactus means first setting all the smaller ones aside on the third tower. That is the same problem with one cactus fewer.', 'If the big cactus is already where it should be, leave it alone: the same problem remains with the others. And the number of the spare tower is 3 minus the other two.'],
          learned: 'You used recursion: a function that solves a big problem by calling itself with a smaller one. That is how computers walk through folders or analyse the code of a program.'
        },
        queens: {
          title: 'The nine queens', topic: 'functions, lists and conditionals', goal: 'Bushes without conflict', rule: 'Two bushes share a row, column or diagonal, or one of the original bushes is missing.',
          idea: 'These bushes are like chess queens: they cannot stand seeing another one in their row, column or diagonals. Place nine on the 9 × 9 field.',
          steps: ['Two are already planted and cannot be removed.', 'Here the edges do not connect the diagonals.', 'Every field comes with two different bushes: memorising a solution will not help.'],
          hints: ['How many bushes can there be in each row? Decide everything in memory before planting anything.', 'What do you do if you reach a row where none fits? The mistake is in an earlier decision.', 'Try a column, go on to the next row and, if there is no way out later, remove it and try another. `mark()` lets you watch it.'],
          learned: 'You used backtracking: try, move on and undo when there is no way out, without wasting time on what is already known to fail. That is how sudokus, timetables and shifts are solved.'
        },
        mud: {
          title: 'Stuck in the mud', topic: 'dictionaries or lists, and while loops', goal: 'Treasure',
          idea: 'It has rained and each tile costs what its number says. The treasure is in the corner, but only the cheapest path counts, and it is hardly ever the shortest.',
          steps: ['Entering a tile uses as many cycles as its number.', '`cost(x, y)` tells you the number of any tile, and `measure()`, where the treasure is.', 'Sometimes it pays to take a detour, or even to go backwards.'],
          hints: ['Work out the path before you move: thinking uses no cycles. What would you write down for each tile?', 'Write down the cheapest known price to reach each tile. If a cheaper way appears, correct it.', 'Which tile do you look at next? If you always pick the cheapest one left, its price can no longer improve.'],
          learned: 'You programmed Dijkstra’s algorithm, from 1959: always explore the cheapest option first. Navigation apps work out their routes with variations of this idea.'
        }
      }
    },
    fr: {
      signature: { color: 'couleur', from: 'départ', to: 'arrivée', tower: 'tour' },
      ui: {
        lab: 'Le Laboratoire', labIntro: 'Défis d’algorithmes. Choisis celui que tu veux, sans ordre.', labKnow: 'Utile à savoir : {0}', labRules: 'Les règles', labCode: 'Ton programme', labDone: 'Défi réussi',
        labCheck: 'Ça marche ici. Essai sur {0} autres parcelles…', labFailed: 'Ça marche ici, mais pas toujours', labFailedText: 'Ton programme résout cette parcelle et échoue sur une autre. Il doit fonctionner sur n’importe laquelle.', labSee: 'Voir la parcelle qui échoue',
        labRecord: 'Tes records', labTicks: '{0} cycles', labSteps: '{0} pas de calcul', labLines: '{0} lignes', labOther: 'Compare : une autre façon de le résoudre'
      },
      error: { labOnly: 'cette commande n’existe que dans Le Laboratoire', notHere: '{0}() ne s’utilise pas dans ce défi', markColor: 'La couleur va de 0 à 4 (0 efface la marque)', tower: 'Les tours sont 0, 1 et 2' },
      log: { pass: 'Cactus {0} : de la tour {1} à la tour {2}', tooBig: 'Impossible : il y a un cactus plus petit en dessous', noPass: 'Il n’y a aucun cactus à déplacer' },
      help: {
        marcar: 'Peint la case (x, y) pour voir ce que pense ton programme. Couleurs : 1 jaune, 2 vert, 3 rouge, 4 bleu ; 0 efface. Ne coûte aucun cycle.',
        coste: 'Cycles nécessaires pour entrer dans la case (x, y). Ne coûte aucun cycle.',
        pasar: 'Déplace le dernier cactus d’une tour à une autre. Coûte 1 cycle.',
        torre: 'Liste des tailles de la tour 0, 1 ou 2, depuis la base. Ne coûte aucun cycle.'
      },
      lab: {
        towers: {
          title: 'Les tours en désordre', topic: 'fonctions et listes', goal: 'Cactus à leur place',
          idea: 'Quelqu’un a réparti cinq cactus sur trois tours. Il faut tous les empiler sur la tour 2 avec le moins de déplacements possible.',
          steps: ['`transfer(0, 2)` déplace le dernier cactus de la tour 0 à la tour 2. Les tours 0, 1 et 2 sont dans les colonnes 0, 2 et 4.', 'Un cactus ne peut jamais se trouver sur un plus petit.', 'Chaque parcelle commence avec une répartition différente.'],
          hints: ['Quel cactus doit être placé avant tous les autres ? Où doivent se trouver les autres à ce moment-là ?', 'Déplacer le grand cactus oblige à écarter d’abord tous les plus petits sur la troisième tour. C’est le même problème avec un cactus de moins.', 'Si le grand cactus est déjà à sa place, n’y touche pas : il reste le même problème avec les autres. Et le numéro de la tour libre est 3 moins les deux autres.'],
          learned: 'Tu as utilisé la récursivité : une fonction qui résout un grand problème en s’appelant elle-même avec un plus petit. C’est ainsi qu’on parcourt les dossiers d’un ordinateur ou qu’on analyse le code d’un programme.'
        },
        queens: {
          title: 'Les neuf reines', topic: 'fonctions, listes et conditions', goal: 'Buissons sans conflit', rule: 'Deux buissons partagent une ligne, une colonne ou une diagonale, ou il manque un buisson de départ.',
          idea: 'Ces buissons sont comme les reines aux échecs : ils ne supportent pas d’en voir un autre sur leur ligne, leur colonne ou leurs diagonales. Places-en neuf sur la parcelle de 9 × 9.',
          steps: ['Deux sont déjà plantés et on ne peut pas les enlever.', 'Ici, les bords ne relient pas les diagonales.', 'Chaque parcelle a deux autres buissons : apprendre une solution par cœur ne sert à rien.'],
          hints: ['Combien de buissons peut-il y avoir sur chaque ligne ? Décide tout en mémoire avant de planter.', 'Que fais-tu si tu arrives à une ligne où aucun ne tient ? L’erreur vient d’une décision précédente.', 'Essaie une colonne, passe à la ligne suivante et, s’il n’y a plus d’issue, retire-la et essaies-en une autre. `mark()` te permet de le voir.'],
          learned: 'Tu as utilisé le retour sur trace (backtracking) : essayer, avancer et revenir en arrière quand il n’y a pas d’issue, sans perdre de temps sur ce qui échoue déjà. C’est ainsi qu’on résout des sudokus et des emplois du temps.'
        },
        mud: {
          title: 'De la boue jusqu’aux roues', topic: 'dictionnaires ou listes, et boucles while', goal: 'Trésor',
          idea: 'Il a plu et chaque case coûte ce qu’indique son numéro. Le trésor est dans le coin, mais seul compte le chemin le moins cher, qui n’est presque jamais le plus court.',
          steps: ['Entrer dans une case coûte autant de cycles que son numéro.', '`cost(x, y)` donne le numéro de n’importe quelle case, et `measure()`, la position du trésor.', 'Parfois, mieux vaut faire un détour, ou même reculer.'],
          hints: ['Calcule le chemin avant de bouger : réfléchir ne coûte aucun cycle. Que noterais-tu pour chaque case ?', 'Note le prix le plus bas connu pour atteindre chaque case. Si un chemin moins cher apparaît, corrige-le.', 'Quelle case regardes-tu ensuite ? Si tu choisis toujours la moins chère de celles qui restent, son prix ne peut plus baisser.'],
          learned: 'Tu as programmé l’algorithme de Dijkstra, de 1959 : toujours explorer d’abord le moins cher. Les applications de navigation calculent leurs trajets avec des variantes de cette idée.'
        }
      }
    },
    pt: {
      signature: { color: 'cor', from: 'origem', to: 'destino', tower: 'torre' },
      ui: {
        lab: 'O Laboratório', labIntro: 'Desafios de algoritmos. Escolhe o que quiseres, sem ordem.', labKnow: 'Convém saber: {0}', labRules: 'As regras', labCode: 'O teu programa', labDone: 'Desafio superado',
        labCheck: 'Aqui funciona. A experimentar noutras {0} parcelas…', labFailed: 'Funciona aqui, mas nem sempre', labFailedText: 'O teu programa resolve esta parcela e falha noutra diferente. Tem de servir para qualquer uma.', labSee: 'Ver a parcela que falha',
        labRecord: 'As tuas marcas', labTicks: '{0} turnos', labSteps: '{0} passos de cálculo', labLines: '{0} linhas', labOther: 'Compara: outra forma de o resolver'
      },
      error: { labOnly: 'esse comando só existe n’O Laboratório', notHere: '{0}() não se usa neste desafio', markColor: 'A cor vai de 0 a 4 (0 apaga a marca)', tower: 'As torres são 0, 1 e 2' },
      log: { pass: 'Cato {0}: da torre {1} para a {2}', tooBig: 'Não cabe: por baixo há um cato mais pequeno', noPass: 'Não há nenhum cato para mover' },
      help: {
        marcar: 'Pinta a casa (x, y) para veres o que o teu programa pensa. Cores: 1 amarelo, 2 verde, 3 vermelho, 4 azul; 0 apaga. Não gasta turnos.',
        coste: 'Turnos que custa entrar na casa (x, y). Não gasta turnos.',
        pasar: 'Move o último cato de uma torre para outra. Gasta 1 turno.',
        torre: 'Lista com os tamanhos da torre 0, 1 ou 2, a partir da base. Não gasta turnos.'
      },
      lab: {
        towers: {
          title: 'As torres baralhadas', topic: 'funções e listas', goal: 'Catos no sítio',
          idea: 'Alguém espalhou cinco catos por três torres. É preciso empilhá-los todos na torre 2 com o mínimo de movimentos possível.',
          steps: ['`transfer(0, 2)` move o último cato da torre 0 para a 2. As torres 0, 1 e 2 estão nas colunas 0, 2 e 4.', 'Um cato nunca pode ficar em cima de outro mais pequeno.', 'Cada parcela começa com uma distribuição diferente.'],
          hints: ['Que cato tem de ser colocado antes de todos os outros? Onde devem estar os restantes nesse momento?', 'Mover o cato grande obriga a afastar antes todos os menores para a terceira torre. É o mesmo problema com menos um cato.', 'Se o cato grande já está no destino, não lhe mexas: fica o mesmo problema com os outros. E o número da torre que sobra é 3 menos as outras duas.'],
          learned: 'Usaste recursividade: uma função que resolve um problema grande chamando-se a si própria com um mais pequeno. É assim que se percorrem as pastas de um computador ou se analisa o código de um programa.'
        },
        queens: {
          title: 'As nove rainhas', topic: 'funções, listas e condicionais', goal: 'Arbustos sem conflito', rule: 'Dois arbustos partilham linha, coluna ou diagonal, ou falta um dos que já lá estavam.',
          idea: 'Estes arbustos são como as rainhas do xadrez: não suportam ver outro na sua linha, na sua coluna nem nas suas diagonais. Coloca nove na parcela de 9 × 9.',
          steps: ['Já há dois plantados e não se podem tirar.', 'Aqui as margens não ligam as diagonais.', 'Cada parcela traz outros dois arbustos: decorar uma solução não serve.'],
          hints: ['Quantos arbustos pode haver em cada linha? Decide tudo na memória antes de semear.', 'O que fazes se chegares a uma linha onde não cabe nenhum? O erro está numa decisão anterior.', 'Experimenta uma coluna, passa à linha seguinte e, se mais à frente não houver saída, tira-a e experimenta outra. `mark()` deixa-te ver isso.'],
          learned: 'Usaste retrocesso (backtracking): experimentar, avançar e desfazer quando não há saída, sem perder tempo com o que já se sabe que falha. É assim que se resolvem sudokus, horários e turnos.'
        },
        mud: {
          title: 'Lama até às rodas', topic: 'dicionários ou listas e ciclos while', goal: 'Tesouro',
          idea: 'Choveu e cada casa custa o que indica o seu número. O tesouro está no canto, mas só vale o caminho mais barato, que quase nunca é o mais curto.',
          steps: ['Entrar numa casa gasta tantos turnos como o seu número.', '`cost(x, y)` diz-te o número de qualquer casa, e `measure()`, onde está o tesouro.', 'Às vezes compensa dar uma volta maior, ou até recuar.'],
          hints: ['Calcula o caminho antes de te moveres: pensar não gasta turnos. O que anotarias de cada casa?', 'Anota o preço mais baixo conhecido para chegar a cada casa. Se aparecer uma forma mais barata, corrige-o.', 'Que casa vês a seguir? Se escolheres sempre a mais barata das que faltam, o seu preço já não pode melhorar.'],
          learned: 'Programaste o algoritmo de Dijkstra, de 1959: explorar sempre primeiro o mais barato. As aplicações de navegação calculam as rotas com variantes desta ideia.'
        }
      }
    }
  };
  for (const [lang, { lab, ...groups }] of Object.entries(textos)) {
    root.Locales[lang].lab = lab;
    for (const [group, words] of Object.entries(groups)) Object.assign(root.Locales[lang][group], words);
  }
  if (isNode) module.exports = textos;
})(typeof window !== 'undefined' ? window : globalThis);

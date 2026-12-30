/* Textos de la clasificación (muro, reto, liga y comparación de marcas) en los cuatro idiomas. Se suman a los de src/i18n/. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  if (isNode) require('./i18n.js');
  const textos = {
    es: {
      ui: { fame: 'Clasificación', compare: 'Comparar', dailyBoard: 'Ver la tabla' },
      cloud: { col_alias: 'Alias y frase', hideDo: 'Retirar de la clasificación', showDo: 'Devolver a la clasificación', isHidden: 'Retirado de la clasificación' },
      fama: {
        wall: 'Muro de la fama', daily: 'Reto diario', league: 'Liga',
        guest: 'Entra con tu cuenta para ver la clasificación y aparecer en ella.',
        error: 'No se ha podido cargar.', retry: 'Reintentar',
        joinTitle: 'Aparece en la clasificación', joinText: 'Los jugadores con cuenta verán tu alias, el aspecto de tu NEO, tus marcas del reto y tus puntos de la liga. Si acabas la campaña, también tu frase, tus estrellas y tu racha. Mejor no uses tu nombre real. Puedes salir cuando quieras.',
        alias: 'Alias', phrase: 'Tu frase para el muro', phraseHelp: 'Hasta 80 caracteres, sin enlaces ni correos.', join: 'Aparecer', save: 'Guardar', cancel: 'Cancelar', leave: 'Dejar de aparecer',
        as: 'Apareces como {0}', edit: 'Cambiar', sign: 'Firmar en el muro',
        badAlias: 'El alias debe tener de 2 a 20 caracteres, sin @, / ni < >.', badPhrase: 'La frase no puede pasar de 80 caracteres ni llevar enlaces o correos.', taken: 'Ese alias ya está cogido.',
        hidden: 'Un administrador te ha retirado de la clasificación: los demás no te ven.',
        wallIntro: 'Quienes han completado las 25 misiones, por orden de llegada.', wallEmpty: 'Nadie ha firmado todavía. El primer puesto está libre.', wallLocked: 'Completa las 25 misiones para dejar aquí tu frase.', wallWait: 'Te falta jugar {0} min con tu cuenta para entrar en el muro.',
        streak: 'Racha de {0}',
        dailyIntro: 'Cuentan los ciclos sumados de las cinco parcelas. Si hay empate, las líneas.', dailyEmpty: 'Nadie lo ha resuelto todavía.', dailyMine: 'Vas en el puesto {0} de {1}, con {2} ciclos y {3} líneas.', dailyNone: 'Resuelve el reto de hoy para entrar en la tabla.', today: 'Hoy', yesterday: 'Ayer',
        place: 'Puesto', player: 'Jugador', ticks: 'Ciclos', lines: 'Líneas', points: 'Puntos',
        tiers: ['Semilla', 'Brote', 'Girasol', 'Calabaza', 'Calabaza de oro'], tier: 'División {0}',
        leagueIntro: 'Cada estrella nueva da 5 puntos, hasta 100 a la semana. Cada reto diario da 20, y hasta 10 más si gastas menos ciclos que los demás.', ends: 'Termina en {0} d {1} h',
        leagueJoin: 'Elige un alias para competir.', leagueStart: 'Consigue una estrella nueva o gana el reto de hoy para entrar en la liga de esta semana.',
        up: 'Suben de división', stay: 'Siguen en su división', down: 'Bajan de división', free: 'Puesto libre', noAlias: 'Jugador sin alias', tie: 'empate en el puesto {0}', lastUp: 'La semana pasada quedaste en el puesto {0} de {1} y subiste de división.', lastDown: 'La semana pasada quedaste en el puesto {0} de {1} y bajaste de división.', lastSame: 'La semana pasada quedaste en el puesto {0} de {1}.',
        compareTitle: 'Tu programa y los demás', few: 'Aún no hay bastantes jugadores para comparar: {0} de 5.', best: 'Nadie lo ha hecho con menos.', beats: 'Mejor que el {0} % de los jugadores.', you: 'Tú: {0}', bar: '{0}: {1} jugadores'
      }
    },
    en: {
      ui: { fame: 'Leaderboards', compare: 'Compare', dailyBoard: 'See the table' },
      cloud: { col_alias: 'Alias and phrase', hideDo: 'Remove from the leaderboards', showDo: 'Return to the leaderboards', isHidden: 'Removed from the leaderboards' },
      fama: {
        wall: 'Hall of fame', daily: 'Daily challenge', league: 'League',
        guest: 'Sign in to see the leaderboards and appear on them.',
        error: 'It could not be loaded.', retry: 'Try again',
        joinTitle: 'Appear on the leaderboards', joinText: 'Players with an account will see your alias, the look of your NEO, your challenge results and your league points. If you finish the campaign, also your phrase, your stars and your streak. Better not to use your real name. You can leave whenever you like.',
        alias: 'Alias', phrase: 'Your phrase for the wall', phraseHelp: 'Up to 80 characters, with no links or email addresses.', join: 'Appear', save: 'Save', cancel: 'Cancel', leave: 'Stop appearing',
        as: 'You appear as {0}', edit: 'Change', sign: 'Sign the wall',
        badAlias: 'The alias must have 2 to 20 characters, without @, / or < >.', badPhrase: 'The phrase cannot be longer than 80 characters or contain links or email addresses.', taken: 'That alias is already taken.',
        hidden: 'An administrator has removed you from the leaderboards: other players cannot see you.',
        wallIntro: 'Everyone who has completed the 25 missions, in order of arrival.', wallEmpty: 'Nobody has signed yet. First place is free.', wallLocked: 'Complete the 25 missions to leave your phrase here.', wallWait: 'Play {0} more min with your account to get on the wall.',
        streak: 'Streak of {0}',
        dailyIntro: 'What counts is the total cycles over the five plots. Lines break ties.', dailyEmpty: 'Nobody has solved it yet.', dailyMine: 'You are in place {0} of {1}, with {2} cycles and {3} lines.', dailyNone: 'Solve today’s challenge to get on the table.', today: 'Today', yesterday: 'Yesterday',
        place: 'Place', player: 'Player', ticks: 'Cycles', lines: 'Lines', points: 'Points',
        tiers: ['Seed', 'Sprout', 'Sunflower', 'Pumpkin', 'Golden pumpkin'], tier: '{0} division',
        leagueIntro: 'Each new star gives 5 points, up to 100 a week. Each daily challenge gives 20, and up to 10 more if you use fewer cycles than the others.', ends: 'Ends in {0} d {1} h',
        leagueJoin: 'Choose an alias to compete.', leagueStart: 'Earn a new star or win today’s challenge to join this week’s league.',
        up: 'Going up a division', stay: 'Staying in their division', down: 'Going down a division', free: 'Open spot', noAlias: 'Player without an alias', tie: 'tied for place {0}', lastUp: 'Last week you finished in place {0} of {1} and went up a division.', lastDown: 'Last week you finished in place {0} of {1} and went down a division.', lastSame: 'Last week you finished in place {0} of {1}.',
        compareTitle: 'Your program and the others', few: 'There are not enough players to compare yet: {0} of 5.', best: 'Nobody has done it with fewer.', beats: 'Better than {0}% of players.', you: 'You: {0}', bar: '{0}: {1} players'
      }
    },
    fr: {
      ui: { fame: 'Classements', compare: 'Comparer', dailyBoard: 'Voir le tableau' },
      cloud: { col_alias: 'Pseudo et phrase', hideDo: 'Retirer des classements', showDo: 'Remettre dans les classements', isHidden: 'Retiré des classements' },
      fama: {
        wall: 'Mur de la gloire', daily: 'Défi du jour', league: 'Ligue',
        guest: 'Connecte-toi pour voir les classements et y apparaître.',
        error: 'Le chargement a échoué.', retry: 'Réessayer',
        joinTitle: 'Apparais dans les classements', joinText: 'Les joueurs qui ont un compte verront ton pseudo, l’apparence de ton NEO, tes résultats du défi et tes points de ligue. Si tu termines la campagne, aussi ta phrase, tes étoiles et ta série. Évite d’utiliser ton vrai nom. Tu peux te retirer quand tu veux.',
        alias: 'Pseudo', phrase: 'Ta phrase pour le mur', phraseHelp: 'Jusqu’à 80 caractères, sans lien ni adresse e-mail.', join: 'Apparaître', save: 'Enregistrer', cancel: 'Annuler', leave: 'Ne plus apparaître',
        as: 'Tu apparais sous le nom {0}', edit: 'Modifier', sign: 'Signer le mur',
        badAlias: 'Le pseudo doit avoir de 2 à 20 caractères, sans @, / ni < >.', badPhrase: 'La phrase ne peut pas dépasser 80 caractères ni contenir de lien ou d’adresse e-mail.', taken: 'Ce pseudo est déjà pris.',
        hidden: 'Un administrateur t’a retiré des classements : les autres joueurs ne te voient pas.',
        wallIntro: 'Celles et ceux qui ont terminé les 25 missions, par ordre d’arrivée.', wallEmpty: 'Personne n’a encore signé. La première place est libre.', wallLocked: 'Termine les 25 missions pour laisser ta phrase ici.', wallWait: 'Joue encore {0} min avec ton compte pour entrer sur le mur.',
        streak: 'Série de {0}',
        dailyIntro: 'On compte les cycles cumulés des cinq parcelles. En cas d’égalité, les lignes.', dailyEmpty: 'Personne ne l’a encore résolu.', dailyMine: 'Tu es à la place {0} sur {1}, avec {2} cycles et {3} lignes.', dailyNone: 'Résous le défi du jour pour entrer dans le tableau.', today: 'Aujourd’hui', yesterday: 'Hier',
        place: 'Place', player: 'Joueur', ticks: 'Cycles', lines: 'Lignes', points: 'Points',
        tiers: ['Graine', 'Pousse', 'Tournesol', 'Citrouille', 'Citrouille d’or'], tier: 'Division {0}',
        leagueIntro: 'Chaque nouvelle étoile donne 5 points, jusqu’à 100 par semaine. Chaque défi du jour en donne 20, et jusqu’à 10 de plus si tu utilises moins de cycles que les autres.', ends: 'Fin dans {0} j {1} h',
        leagueJoin: 'Choisis un pseudo pour participer.', leagueStart: 'Gagne une nouvelle étoile ou réussis le défi du jour pour entrer dans la ligue de cette semaine.',
        up: 'Montent d’une division', stay: 'Restent dans leur division', down: 'Descendent d’une division', free: 'Place libre', noAlias: 'Joueur sans alias', tie: 'à égalité à la place {0}', lastUp: 'La semaine dernière, tu as fini à la place {0} sur {1} et tu es monté d’une division.', lastDown: 'La semaine dernière, tu as fini à la place {0} sur {1} et tu es descendu d’une division.', lastSame: 'La semaine dernière, tu as fini à la place {0} sur {1}.',
        compareTitle: 'Ton programme et les autres', few: 'Il n’y a pas encore assez de joueurs pour comparer : {0} sur 5.', best: 'Personne n’a fait avec moins.', beats: 'Mieux que {0} % des joueurs.', you: 'Toi : {0}', bar: '{0} : {1} joueurs'
      }
    },
    pt: {
      ui: { fame: 'Classificações', compare: 'Comparar', dailyBoard: 'Ver a tabela' },
      cloud: { col_alias: 'Alcunha e frase', hideDo: 'Retirar das classificações', showDo: 'Devolver às classificações', isHidden: 'Retirado das classificações' },
      fama: {
        wall: 'Mural da fama', daily: 'Desafio diário', league: 'Liga',
        guest: 'Entra com a tua conta para veres as classificações e apareceres nelas.',
        error: 'Não foi possível carregar.', retry: 'Tentar de novo',
        joinTitle: 'Aparece nas classificações', joinText: 'Os jogadores com conta verão a tua alcunha, o aspeto do teu NEO, os teus resultados do desafio e os teus pontos da liga. Se acabares a campanha, também a tua frase, as tuas estrelas e a tua série. É melhor não usares o teu nome verdadeiro. Podes sair quando quiseres.',
        alias: 'Alcunha', phrase: 'A tua frase para o mural', phraseHelp: 'Até 80 caracteres, sem ligações nem e-mails.', join: 'Aparecer', save: 'Guardar', cancel: 'Cancelar', leave: 'Deixar de aparecer',
        as: 'Apareces como {0}', edit: 'Alterar', sign: 'Assinar o mural',
        badAlias: 'A alcunha deve ter de 2 a 20 caracteres, sem @, / nem < >.', badPhrase: 'A frase não pode passar de 80 caracteres nem ter ligações ou e-mails.', taken: 'Essa alcunha já está ocupada.',
        hidden: 'Um administrador retirou-te das classificações: os outros jogadores não te veem.',
        wallIntro: 'Quem completou as 25 missões, por ordem de chegada.', wallEmpty: 'Ainda ninguém assinou. O primeiro lugar está livre.', wallLocked: 'Completa as 25 missões para deixares aqui a tua frase.', wallWait: 'Falta-te jogar {0} min com a tua conta para entrares no mural.',
        streak: 'Série de {0}',
        dailyIntro: 'Contam os ciclos somados das cinco parcelas. Em caso de empate, as linhas.', dailyEmpty: 'Ainda ninguém o resolveu.', dailyMine: 'Estás no lugar {0} de {1}, com {2} ciclos e {3} linhas.', dailyNone: 'Resolve o desafio de hoje para entrares na tabela.', today: 'Hoje', yesterday: 'Ontem',
        place: 'Lugar', player: 'Jogador', ticks: 'Ciclos', lines: 'Linhas', points: 'Pontos',
        tiers: ['Semente', 'Rebento', 'Girassol', 'Abóbora', 'Abóbora de ouro'], tier: 'Divisão {0}',
        leagueIntro: 'Cada estrela nova dá 5 pontos, até 100 por semana. Cada desafio diário dá 20, e até mais 10 se gastares menos ciclos do que os outros.', ends: 'Termina em {0} d {1} h',
        leagueJoin: 'Escolhe uma alcunha para competires.', leagueStart: 'Consegue uma estrela nova ou ganha o desafio de hoje para entrares na liga desta semana.',
        up: 'Sobem de divisão', stay: 'Continuam na sua divisão', down: 'Descem de divisão', free: 'Lugar livre', noAlias: 'Jogador sem alcunha', tie: 'empate no lugar {0}', lastUp: 'Na semana passada ficaste no lugar {0} de {1} e subiste de divisão.', lastDown: 'Na semana passada ficaste no lugar {0} de {1} e desceste de divisão.', lastSame: 'Na semana passada ficaste no lugar {0} de {1}.',
        compareTitle: 'O teu programa e os outros', few: 'Ainda não há jogadores suficientes para comparar: {0} de 5.', best: 'Ninguém o fez com menos.', beats: 'Melhor do que {0} % dos jogadores.', you: 'Tu: {0}', bar: '{0}: {1} jogadores'
      }
    }
  };
  for (const [lang, { fama, ...groups }] of Object.entries(textos)) {
    root.Locales[lang].fama = fama;
    for (const [group, words] of Object.entries(groups)) Object.assign(root.Locales[lang][group], words);
  }
  if (isNode) module.exports = textos;
})(typeof window !== 'undefined' ? window : globalThis);

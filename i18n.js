/* QYZ4U internationalisation
   ---------------------------------------------------------------------------
   HOW TO ADD A LANGUAGE: add ONE entry to I18N below, keyed by the BCP-47 language code, e.g.
       de: { name:'Deutsch', dir:'ltr', s:{ pairBtn:'💞 Verbinden', ... } },
   - name = the language's own name (shown in the selector); dir = 'ltr' or 'rtl' (rtl flips the page layout).
   - s = strings. Any key you leave out falls back to English (en), so you can translate gradually.
   - {name} placeholders are filled in by t('key', {name:...}); keep them unchanged in your translation.
   - Plurals: if a count var called n is passed, t() first looks for key_one (n=1) / key_other, then plain key.
   - Static HTML uses data-i18n="key" (text/HTML), data-i18n-ph="key" (placeholder), data-i18n-aria="key".
   Nothing else needs to change: the selector is built from this dictionary automatically.
   The brand name QYZ4U is never translated. Quiz-bank question text is NOT translated (interface only).
   --------------------------------------------------------------------------- */
window.I18N = {
en:{ name:'English', dir:'ltr', s:{
  langLabel:'Language', loading:'Loading…', pairing:'Pairing…', close:'Close', infoBtn:'ℹ️ Information', infoTitle:'Information',
  infoAbout:'QYZ4U is a couples quiz: take turns making 10-question quizzes about yourselves and see who knows who best. No accounts, no links – just your two names.',
  infoPrivTitle:'Private image',
  infoDisclaimer:'This private image is for viewing only during this session. Please do not download it, screenshot it to keep, or store it. The app clears it from this browser after viewing and when you leave the page, but it cannot stop a screenshot.',
  logoAria:'QYZ4U logo, a heart pierced by a cupid arrow',
  intro1:'The couples quiz. Take turns making 10-question quizzes about yourselves and see who knows who best.', intro2:'No links, no logins – just your two names.',
  yourName:'Your name', partnerName:"Your partner's name", phMe:'e.g. Jacob', phOther:'e.g. Pami', pairBtn:'💞 Pair us up',
  pairHelp:"Your partner opens this same page on their phone and types the same two names the other way round. The app matches you as a couple automatically (capitals and spaces don't matter).",
  pairWarn:"Heads-up: anyone who types exactly the same two names lands in the same game, so don't post both full names publicly.",
  errBoth:'Type both names.', errDiff:'The two names need to be different.', switchConfirm:'Switch names? Your scores stay saved under the old names.',
  paired:'💞 <b>{me}</b> &amp; <b>{other}</b> are paired', waiting:'⏳ <b>Waiting for {other}</b> to join.',
  waitHelp:"Ask {other} to open this page and type <b>{other}</b> as their name and <b>{me}</b> as partner. You can make a quiz now – it'll be waiting.",
  madeYouQuiz:'🎯 {by} made you a quiz!', nQuestions_one:'{n} question', nQuestions_other:'{n} questions', answeredSuffix:' · {k} answered',
  carryOn:'Carry on', playNow:'Play now', makeQuiz:'✏️ Make a quiz for {other}', yourQuizzes:'Your quizzes',
  theyGot:'{who} got {score}', answering:'{who} is answering ({k}/{n})', waitingFor:'Waiting for {who}', shareIG:'Share to Instagram',
  freshLeft:'{left} of {total} bank questions still fresh', switchNames:'switch names', privAttached:'🔒 Private image attached',
  outOf:'{s} out of {t}', sbOutOf:'out of {t} · ', rounds_one:'{n} round', rounds_other:'{n} rounds',
  roundRow:"Round {i}: {to} on {by}'s quiz", winning:'{who} is winning by {d} 🏆', allSquare:'All square 🤝', noRounds:'No rounds yet – make the first quiz!',
  tagPlayful:'😜 playful', tagRomantic:'💕 romantic', mixPlayful:'😜 Playful', mixBalanced:'⚖️ Half & half', mixRomantic:'💕 Romantic',
  newQuiz:'New quiz', createSub:'From {me} to {other} · {nq} questions · 3 or 4 options each', quizTitle:'Quiz title', titleDefault:'How well do you know {me}? #{n}',
  autoGen:'Auto-generate', genBtn:'Generate 10 questions', regenBtn:'Regenerate – fresh 10',
  leftFresh:'{left} of {total} bank questions still fresh (never used by either of you)',
  aboutYou:'Questions are about <b>you</b>. Tap ✓ on <b>your own true answer</b> for each. Edit anything you like.',
  allUsed:"All {total} bank questions have been used in earlier quizzes, and I won't repeat any. Write your own below.",
  onlyFresh_one:'Only {n} fresh bank question left – write the other {m} yourself (no repeats).', onlyFresh_other:'Only {n} fresh bank questions left – write the other {m} yourself (no repeats).',
  mixLeans:'Not enough fresh questions of one type left, so the mix leans the other way.',
  questionN:'Question {i}', ideas:'💡 Ideas', noIdeas:'No fresh ideas left.', lblQuestion:'Question', phQuestion:'Write a question about you / us',
  lblOptions:'Options', phOption:'Option {j}', ariaTrue:'true answer {j}',
  pWrite:'Write the question', pUsed:'Already used in an earlier quiz – change it', pSame:'Same as another question in this quiz',
  pFill:'Fill in all {n} options', pTwoSame:'Two options are the same', pTick:'Tap ✓ next to your true answer',
  ready:'✓ Ready', readyN:'{k} of {n} ready', sendTo:'💌 Send to {other} →', sending:'Sending…',
  imgTitle:'Private image (optional)', imgHelp:"Attach one private picture. {other} can't see it while playing – it only appears if they score a perfect {n} out of {n}. It is not previewed here.",
  imgChoose:'🔒 Choose image', imgAttached:'🔒 Private image attached', imgRemove:'Remove', imgWorking:'Preparing image…',
  imgFileTooBig:'That file is too large (max {mb} MB). Please pick a smaller image.', imgTooBig:"That image is still too large after shrinking it. Please pick a smaller or simpler picture.", imgBad:"Couldn't read that file as an image.",
  sentTitle:'Sent! 💌', sentBody:"“{title}” is waiting for {other}. They'll see it as soon as they open QYZ4U – nothing to copy or send.",
  saved_one:'✓ Saved on {n} server', saved_other:'✓ Saved on {n} servers', saving:'Saving…', shareStory:'📸 Share to Instagram story', backScore:'Back to scoreboard',
  quizzedYou:'{by} quizzed you! 💘', playIntro:'“{title}” · {nq}. Pick the answer {by} chose. Each answer locks in when you tap it.', start:'Start', loadingQuiz:'Loading quiz…',
  qOfN:'Question {i} of {n}', score:'Score {s}', correct:'Correct!', notQuite:'Not quite – {by} chose “{ans}”', next:'Next question →', seeScore:'See my score →',
  waitingPlay:'Waiting for {who} to play.', youGot:'You got', whoGot:'{who} got', onTheirQuiz:"on {by}'s quiz “{title}”", onYourQuiz:'on your quiz “{title}”',
  shareScoreStory:'📸 Share score to Instagram story', myTurn:'My turn – make a quiz for {other}', makeAnother:'Make another quiz for {other}', scoreboardBtn:'Scoreboard', back:'Back',
  privHead:'🎁 A private picture, just for you:', privLoading:'🔒 Your private picture is on its way…', privCleared:'🔒 The private image has been cleared from this browser.',
  synced:'Synced · {n} of {total} servers', connecting:'Connecting… (works offline, syncs when back)',
  storyTook:"{to} took {by}'s quiz", storyMade:'{by} made a quiz for {to}', questionsWord:'questions', perfect:'Perfect score!', notBad:'Not bad at all!', improve:'Room to improve…',
  canGet:'Can {to} get {n} out of {n}?', storyScored:'{to} scored {s} out of {n}', runningScore:'RUNNING SCORE', canBeat:'Can you beat that? 💘', storyAlt:'Story image',
  shareTextScore:"{to} scored {s} out of {n} on {by}'s quiz “{title}” 💘", shareTextQuiz:'{by} made {to} a {n}-question quiz: “{title}” 💘',
  igSheetTitle:'Share to Instagram', saveImg:'⬇️ Save image', shareTextInstead:'🔗 Share the text instead',
  igFine:"Websites can't post straight into Instagram Stories. Save the image (or long-press it → Save to Photos), then open Instagram → Your story → pick it from your camera roll.",
  copied:'Copied – paste it anywhere', copyPrompt:'Copy this:'
}},
es:{ name:'Español', dir:'ltr', s:{
  langLabel:'Idioma', loading:'Cargando…', pairing:'Emparejando…', close:'Cerrar', infoBtn:'ℹ️ Información', infoTitle:'Información',
  infoAbout:'QYZ4U es un quiz para parejas: túrnense para crear cuestionarios de 10 preguntas sobre ustedes y vean quién conoce mejor al otro. Sin cuentas ni enlaces: solo sus dos nombres.',
  infoPrivTitle:'Imagen privada',
  infoDisclaimer:'Esta imagen privada es solo para verla durante esta sesión. Por favor, no la descargues, no hagas una captura de pantalla para conservarla ni la guardes. La app la borra de este navegador después de verla y cuando sales de la página, pero no puede impedir una captura de pantalla.',
  logoAria:'Logotipo de QYZ4U, un corazón atravesado por una flecha de cupido',
  intro1:'El quiz para parejas. Túrnense para crear cuestionarios de 10 preguntas sobre ustedes y vean quién conoce mejor al otro.', intro2:'Sin enlaces ni cuentas: solo sus dos nombres.',
  yourName:'Tu nombre', partnerName:'El nombre de tu pareja', phMe:'p. ej. Jacob', phOther:'p. ej. Pami', pairBtn:'💞 Emparejarnos',
  pairHelp:'Tu pareja abre esta misma página en su móvil y escribe los mismos dos nombres al revés. La app los empareja automáticamente (las mayúsculas y los espacios no importan).',
  pairWarn:'Ojo: cualquiera que escriba exactamente los mismos dos nombres entra en la misma partida, así que no publiques ambos nombres completos.',
  errBoth:'Escribe los dos nombres.', errDiff:'Los dos nombres deben ser distintos.', switchConfirm:'¿Cambiar nombres? Tus puntuaciones se guardan con los nombres anteriores.',
  paired:'💞 <b>{me}</b> y <b>{other}</b> están emparejados', waiting:'⏳ <b>Esperando a {other}</b>.',
  waitHelp:'Pídele a {other} que abra esta página y escriba <b>{other}</b> como su nombre y <b>{me}</b> como pareja. Ya puedes crear un quiz: estará esperando.',
  madeYouQuiz:'🎯 ¡{by} te ha hecho un quiz!', nQuestions_one:'{n} pregunta', nQuestions_other:'{n} preguntas', answeredSuffix:' · {k} respondidas',
  carryOn:'Continuar', playNow:'Jugar ya', makeQuiz:'✏️ Crear un quiz para {other}', yourQuizzes:'Tus quizzes',
  theyGot:'{who} sacó {score}', answering:'{who} está respondiendo ({k}/{n})', waitingFor:'Esperando a {who}', shareIG:'Compartir en Instagram',
  freshLeft:'Quedan {left} de {total} preguntas del banco sin usar', switchNames:'cambiar nombres', privAttached:'🔒 Imagen privada adjunta',
  outOf:'{s} de {t}', sbOutOf:'de {t} · ', rounds_one:'{n} ronda', rounds_other:'{n} rondas',
  roundRow:'Ronda {i}: {to} en el quiz de {by}', winning:'{who} gana por {d} 🏆', allSquare:'Empate 🤝', noRounds:'Aún no hay rondas: ¡crea el primer quiz!',
  tagPlayful:'😜 divertida', tagRomantic:'💕 romántica', mixPlayful:'😜 Divertidas', mixBalanced:'⚖️ Mitad y mitad', mixRomantic:'💕 Románticas',
  newQuiz:'Nuevo quiz', createSub:'De {me} para {other} · {nq} preguntas · 3 o 4 opciones cada una', quizTitle:'Título del quiz', titleDefault:'¿Cuánto conoces a {me}? #{n}',
  autoGen:'Generar automáticamente', genBtn:'Generar 10 preguntas', regenBtn:'Regenerar: 10 nuevas',
  leftFresh:'Quedan {left} de {total} preguntas del banco sin usar (ninguno de los dos las ha usado)',
  aboutYou:'Las preguntas son sobre <b>ti</b>. Toca ✓ en <b>tu respuesta verdadera</b> de cada una. Edita lo que quieras.',
  allUsed:'Las {total} preguntas del banco ya se usaron en quizzes anteriores y no repito ninguna. Escribe las tuyas abajo.',
  onlyFresh_one:'Solo queda {n} pregunta nueva del banco: escribe tú las otras {m} (sin repetir).', onlyFresh_other:'Solo quedan {n} preguntas nuevas del banco: escribe tú las otras {m} (sin repetir).',
  mixLeans:'No quedan suficientes preguntas nuevas de un tipo, así que la mezcla se inclina hacia el otro.',
  questionN:'Pregunta {i}', ideas:'💡 Ideas', noIdeas:'No quedan ideas nuevas.', lblQuestion:'Pregunta', phQuestion:'Escribe una pregunta sobre ti / nosotros',
  lblOptions:'Opciones', phOption:'Opción {j}', ariaTrue:'respuesta verdadera {j}',
  pWrite:'Escribe la pregunta', pUsed:'Ya se usó en un quiz anterior: cámbiala', pSame:'Igual que otra pregunta de este quiz',
  pFill:'Rellena las {n} opciones', pTwoSame:'Dos opciones son iguales', pTick:'Toca ✓ junto a tu respuesta verdadera',
  ready:'✓ Lista', readyN:'{k} de {n} listas', sendTo:'💌 Enviar a {other} →', sending:'Enviando…',
  imgTitle:'Imagen privada (opcional)', imgHelp:'Adjunta una imagen privada. {other} no puede verla mientras juega: solo aparece si saca un {n} de {n} perfecto. Aquí no se muestra una vista previa.',
  imgChoose:'🔒 Elegir imagen', imgAttached:'🔒 Imagen privada adjunta', imgRemove:'Quitar', imgWorking:'Preparando imagen…',
  imgFileTooBig:'Ese archivo es demasiado grande (máx. {mb} MB). Elige una imagen más pequeña.', imgTooBig:'La imagen sigue siendo demasiado grande tras reducirla. Elige una más pequeña o sencilla.', imgBad:'No se pudo leer ese archivo como imagen.',
  sentTitle:'¡Enviado! 💌', sentBody:'“{title}” está esperando a {other}. Lo verá en cuanto abra QYZ4U: no hay nada que copiar ni enviar.',
  saved_one:'✓ Guardado en {n} servidor', saved_other:'✓ Guardado en {n} servidores', saving:'Guardando…', shareStory:'📸 Compartir en historia de Instagram', backScore:'Volver al marcador',
  quizzedYou:'¡{by} te ha puesto a prueba! 💘', playIntro:'“{title}” · {nq}. Elige la respuesta que eligió {by}. Cada respuesta se fija al tocarla.', start:'Empezar', loadingQuiz:'Cargando quiz…',
  qOfN:'Pregunta {i} de {n}', score:'Puntos {s}', correct:'¡Correcto!', notQuite:'Casi: {by} eligió “{ans}”', next:'Siguiente pregunta →', seeScore:'Ver mi puntuación →',
  waitingPlay:'Esperando a que {who} juegue.', youGot:'Sacaste', whoGot:'{who} sacó', onTheirQuiz:'en el quiz “{title}” de {by}', onYourQuiz:'en tu quiz “{title}”',
  shareScoreStory:'📸 Compartir puntuación en historia de Instagram', myTurn:'Mi turno: crear un quiz para {other}', makeAnother:'Crear otro quiz para {other}', scoreboardBtn:'Marcador', back:'Atrás',
  privHead:'🎁 Una imagen privada, solo para ti:', privLoading:'🔒 Tu imagen privada está en camino…', privCleared:'🔒 La imagen privada se ha borrado de este navegador.',
  synced:'Sincronizado · {n} de {total} servidores', connecting:'Conectando… (funciona sin conexión y se sincroniza al volver)',
  storyTook:'{to} hizo el quiz de {by}', storyMade:'{by} creó un quiz para {to}', questionsWord:'preguntas', perfect:'¡Puntuación perfecta!', notBad:'¡Nada mal!', improve:'Se puede mejorar…',
  canGet:'¿Podrá {to} sacar {n} de {n}?', storyScored:'{to} sacó {s} de {n}', runningScore:'MARCADOR', canBeat:'¿Puedes superarlo? 💘', storyAlt:'Imagen de la historia',
  shareTextScore:'{to} sacó {s} de {n} en el quiz “{title}” de {by} 💘', shareTextQuiz:'{by} le hizo a {to} un quiz de {n} preguntas: “{title}” 💘',
  igSheetTitle:'Compartir en Instagram', saveImg:'⬇️ Guardar imagen', shareTextInstead:'🔗 Compartir el texto',
  igFine:'Las webs no pueden publicar directamente en las historias de Instagram. Guarda la imagen (o mantén pulsada → Guardar en Fotos), luego abre Instagram → Tu historia → elígela del carrete.',
  copied:'Copiado: pégalo donde quieras', copyPrompt:'Copia esto:'
}},
fr:{ name:'Français', dir:'ltr', s:{
  langLabel:'Langue', loading:'Chargement…', pairing:'Association…', close:'Fermer', infoBtn:'ℹ️ Informations', infoTitle:'Informations',
  infoAbout:'QYZ4U est un quiz pour couples : créez à tour de rôle des quiz de 10 questions sur vous et voyez qui connaît le mieux l’autre. Pas de compte, pas de lien – juste vos deux prénoms.',
  infoPrivTitle:'Image privée',
  infoDisclaimer:'Cette image privée est à regarder uniquement pendant cette session. Merci de ne pas la télécharger, d’en faire une capture d’écran pour la garder, ni de la conserver. L’application l’efface de ce navigateur après l’affichage et quand vous quittez la page, mais elle ne peut pas empêcher une capture d’écran.',
  logoAria:'Logo QYZ4U, un cœur transpercé par une flèche de cupidon',
  intro1:'Le quiz des couples. Créez à tour de rôle des quiz de 10 questions sur vous et voyez qui connaît le mieux l’autre.', intro2:'Pas de lien, pas de connexion – juste vos deux prénoms.',
  yourName:'Votre prénom', partnerName:'Le prénom de votre partenaire', phMe:'ex. Jacob', phOther:'ex. Pami', pairBtn:'💞 Nous associer',
  pairHelp:'Votre partenaire ouvre cette même page sur son téléphone et saisit les deux mêmes prénoms dans l’autre sens. L’appli vous associe automatiquement (majuscules et espaces sans importance).',
  pairWarn:'Attention : toute personne qui saisit exactement les deux mêmes prénoms arrive dans la même partie, ne publiez donc pas vos deux noms complets.',
  errBoth:'Saisissez les deux prénoms.', errDiff:'Les deux prénoms doivent être différents.', switchConfirm:'Changer de prénoms ? Vos scores restent enregistrés sous les anciens prénoms.',
  paired:'💞 <b>{me}</b> et <b>{other}</b> sont associés', waiting:'⏳ <b>En attente de {other}</b>.',
  waitHelp:'Demandez à {other} d’ouvrir cette page et de saisir <b>{other}</b> comme prénom et <b>{me}</b> comme partenaire. Vous pouvez déjà créer un quiz : il attendra.',
  madeYouQuiz:'🎯 {by} vous a fait un quiz !', nQuestions_one:'{n} question', nQuestions_other:'{n} questions', answeredSuffix:' · {k} répondues',
  carryOn:'Continuer', playNow:'Jouer', makeQuiz:'✏️ Créer un quiz pour {other}', yourQuizzes:'Vos quiz',
  theyGot:'{who} a obtenu {score}', answering:'{who} est en train de répondre ({k}/{n})', waitingFor:'En attente de {who}', shareIG:'Partager sur Instagram',
  freshLeft:'{left} questions sur {total} encore inédites', switchNames:'changer de prénoms', privAttached:'🔒 Image privée jointe',
  outOf:'{s} sur {t}', sbOutOf:'sur {t} · ', rounds_one:'{n} manche', rounds_other:'{n} manches',
  roundRow:'Manche {i} : {to} sur le quiz de {by}', winning:'{who} mène de {d} 🏆', allSquare:'Égalité 🤝', noRounds:'Pas encore de manche – créez le premier quiz !',
  tagPlayful:'😜 amusante', tagRomantic:'💕 romantique', mixPlayful:'😜 Amusantes', mixBalanced:'⚖️ Moitié-moitié', mixRomantic:'💕 Romantiques',
  newQuiz:'Nouveau quiz', createSub:'De {me} pour {other} · {nq} questions · 3 ou 4 choix chacune', quizTitle:'Titre du quiz', titleDefault:'Connaissez-vous bien {me} ? #{n}',
  autoGen:'Génération automatique', genBtn:'Générer 10 questions', regenBtn:'Régénérer – 10 nouvelles',
  leftFresh:'{left} questions sur {total} encore inédites (jamais utilisées par l’un de vous)',
  aboutYou:'Les questions parlent de <b>vous</b>. Touchez ✓ sur <b>votre vraie réponse</b> à chaque fois. Modifiez ce que vous voulez.',
  allUsed:'Les {total} questions de la banque ont déjà servi dans des quiz précédents et je n’en répète aucune. Écrivez les vôtres ci-dessous.',
  onlyFresh_one:'Plus qu’{n} question inédite – écrivez-en vous-même {m} autres (sans répétition).', onlyFresh_other:'Plus que {n} questions inédites – écrivez-en vous-même {m} autres (sans répétition).',
  mixLeans:'Plus assez de questions inédites d’un type, le mélange penche donc de l’autre côté.',
  questionN:'Question {i}', ideas:'💡 Idées', noIdeas:'Plus d’idées inédites.', lblQuestion:'Question', phQuestion:'Écrivez une question sur vous / nous',
  lblOptions:'Choix', phOption:'Choix {j}', ariaTrue:'vraie réponse {j}',
  pWrite:'Écrivez la question', pUsed:'Déjà utilisée dans un quiz précédent – modifiez-la', pSame:'Identique à une autre question de ce quiz',
  pFill:'Remplissez les {n} choix', pTwoSame:'Deux choix sont identiques', pTick:'Touchez ✓ à côté de votre vraie réponse',
  ready:'✓ Prête', readyN:'{k} sur {n} prêtes', sendTo:'💌 Envoyer à {other} →', sending:'Envoi…',
  imgTitle:'Image privée (facultatif)', imgHelp:'Joignez une image privée. {other} ne peut pas la voir pendant le jeu : elle n’apparaît que pour un score parfait de {n} sur {n}. Aucun aperçu ici.',
  imgChoose:'🔒 Choisir une image', imgAttached:'🔒 Image privée jointe', imgRemove:'Retirer', imgWorking:'Préparation de l’image…',
  imgFileTooBig:'Ce fichier est trop volumineux (max. {mb} Mo). Choisissez une image plus petite.', imgTooBig:'L’image reste trop lourde même réduite. Choisissez une image plus petite ou plus simple.', imgBad:'Impossible de lire ce fichier comme une image.',
  sentTitle:'Envoyé ! 💌', sentBody:'« {title} » attend {other}. Il/elle le verra dès l’ouverture de QYZ4U – rien à copier ni à envoyer.',
  saved_one:'✓ Enregistré sur {n} serveur', saved_other:'✓ Enregistré sur {n} serveurs', saving:'Enregistrement…', shareStory:'📸 Partager en story Instagram', backScore:'Retour au tableau des scores',
  quizzedYou:'{by} vous a fait passer un quiz ! 💘', playIntro:'« {title} » · {nq}. Choisissez la réponse de {by}. Chaque réponse est verrouillée dès que vous la touchez.', start:'Commencer', loadingQuiz:'Chargement du quiz…',
  qOfN:'Question {i} sur {n}', score:'Score {s}', correct:'Correct !', notQuite:'Pas tout à fait – {by} a choisi « {ans} »', next:'Question suivante →', seeScore:'Voir mon score →',
  waitingPlay:'En attente que {who} joue.', youGot:'Vous avez obtenu', whoGot:'{who} a obtenu', onTheirQuiz:'sur le quiz « {title} » de {by}', onYourQuiz:'sur votre quiz « {title} »',
  shareScoreStory:'📸 Partager le score en story Instagram', myTurn:'À mon tour – créer un quiz pour {other}', makeAnother:'Créer un autre quiz pour {other}', scoreboardBtn:'Scores', back:'Retour',
  privHead:'🎁 Une image privée, rien que pour vous :', privLoading:'🔒 Votre image privée arrive…', privCleared:'🔒 L’image privée a été effacée de ce navigateur.',
  synced:'Synchronisé · {n} serveurs sur {total}', connecting:'Connexion… (fonctionne hors ligne, synchronise au retour)',
  storyTook:'{to} a fait le quiz de {by}', storyMade:'{by} a créé un quiz pour {to}', questionsWord:'questions', perfect:'Score parfait !', notBad:'Pas mal du tout !', improve:'Peut mieux faire…',
  canGet:'{to} peut-il/elle obtenir {n} sur {n} ?', storyScored:'{to} a obtenu {s} sur {n}', runningScore:'SCORE CUMULÉ', canBeat:'Saurez-vous faire mieux ? 💘', storyAlt:'Image de la story',
  shareTextScore:'{to} a obtenu {s} sur {n} au quiz « {title} » de {by} 💘', shareTextQuiz:'{by} a fait un quiz de {n} questions à {to} : « {title} » 💘',
  igSheetTitle:'Partager sur Instagram', saveImg:'⬇️ Enregistrer l’image', shareTextInstead:'🔗 Partager le texte à la place',
  igFine:'Les sites web ne peuvent pas publier directement dans les stories Instagram. Enregistrez l’image (ou appui long → Enregistrer dans Photos), puis ouvrez Instagram → Votre story → choisissez-la dans la pellicule.',
  copied:'Copié – collez-le où vous voulez', copyPrompt:'Copiez ceci :'
}},
ja:{ name:'日本語', dir:'ltr', s:{
  langLabel:'言語', loading:'読み込み中…', pairing:'ペアリング中…', close:'閉じる', infoBtn:'ℹ️ 情報', infoTitle:'情報',
  infoAbout:'QYZ4Uはカップル向けクイズです。交代で自分についての10問クイズを作って、どちらが相手をよく知っているか競いましょう。アカウントもリンクも不要、2人の名前だけで使えます。',
  infoPrivTitle:'プライベート画像',
  infoDisclaimer:'このプライベート画像は、今回のセッション中に見るためだけのものです。ダウンロードしたり、保存目的でスクリーンショットを撮ったり、保管したりしないでください。アプリは、表示後およびページを離れたときにこのブラウザから画像を消去しますが、スクリーンショットを防ぐことはできません。',
  logoAria:'QYZ4Uのロゴ：キューピッドの矢が刺さったハート',
  intro1:'カップルのためのクイズ。交代で自分についての10問クイズを作って、どちらが相手をよく知っているか競いましょう。', intro2:'リンクもログインも不要、2人の名前だけ。',
  yourName:'あなたの名前', partnerName:'パートナーの名前', phMe:'例：Jacob', phOther:'例：Pami', pairBtn:'💞 ペアになる',
  pairHelp:'パートナーは自分のスマホで同じページを開き、2つの名前を逆にして入力します。アプリが自動でカップルとして照合します（大文字・小文字やスペースは区別されません）。',
  pairWarn:'注意：まったく同じ2つの名前を入力した人は同じゲームに入ってしまうため、2人のフルネームを公開しないでください。',
  errBoth:'両方の名前を入力してください。', errDiff:'2つの名前は異なる必要があります。', switchConfirm:'名前を切り替えますか？スコアは元の名前で保存されたままです。',
  paired:'💞 <b>{me}</b> と <b>{other}</b> がペアになりました', waiting:'⏳ <b>{other}</b> の参加を待っています。',
  waitHelp:'{other} にこのページを開いてもらい、名前に <b>{other}</b>、パートナーに <b>{me}</b> と入力してもらってください。クイズは今すぐ作れます。待っていてくれます。',
  madeYouQuiz:'🎯 {by} があなたにクイズを作りました！', nQuestions:'{n}問', answeredSuffix:'・{k}問回答済み',
  carryOn:'続ける', playNow:'今すぐプレイ', makeQuiz:'✏️ {other} にクイズを作る', yourQuizzes:'あなたのクイズ',
  theyGot:'{who}は{score}', answering:'{who} が回答中 ({k}/{n})', waitingFor:'{who} を待っています', shareIG:'Instagramで共有',
  freshLeft:'問題バンクの未使用は {total} 問中 {left} 問', switchNames:'名前を切り替える', privAttached:'🔒 プライベート画像が添付されています',
  outOf:'{t}問中{s}問', sbOutOf:'{t}問中・', rounds:'{n}ラウンド',
  roundRow:'ラウンド{i}：{by}のクイズに挑戦した{to}', winning:'{who} が {d} 点リード 🏆', allSquare:'引き分け 🤝', noRounds:'まだラウンドがありません。最初のクイズを作りましょう！',
  tagPlayful:'😜 おふざけ', tagRomantic:'💕 ロマンチック', mixPlayful:'😜 おふざけ', mixBalanced:'⚖️ 半々', mixRomantic:'💕 ロマンチック',
  newQuiz:'新しいクイズ', createSub:'{me} から {other} へ・{nq}問・各3または4択', quizTitle:'クイズのタイトル', titleDefault:'{me}のことをどれだけ知ってる？ #{n}',
  autoGen:'自動生成', genBtn:'10問を生成', regenBtn:'再生成 – 新しい10問',
  leftFresh:'問題バンクの未使用は {total} 問中 {left} 問（2人とも未使用）',
  aboutYou:'質問は<b>あなた</b>についてです。各問で<b>あなたの本当の答え</b>の ✓ をタップしてください。自由に編集できます。',
  allUsed:'問題バンクの {total} 問はすべて過去のクイズで使われており、重複は出しません。下に自分で書いてください。',
  onlyFresh:'未使用の問題バンクは残り {n} 問です。残りの {m} 問は自分で書いてください（重複なし）。',
  mixLeans:'片方のタイプの未使用問題が足りないため、もう一方に偏ります。',
  questionN:'第{i}問', ideas:'💡 ヒント', noIdeas:'新しいアイデアはもうありません。', lblQuestion:'質問', phQuestion:'あなた／2人についての質問を書く',
  lblOptions:'選択肢', phOption:'選択肢{j}', ariaTrue:'正解{j}',
  pWrite:'質問を書いてください', pUsed:'以前のクイズで使用済みです。変更してください', pSame:'このクイズ内の別の質問と同じです',
  pFill:'{n}個の選択肢をすべて入力してください', pTwoSame:'同じ選択肢があります', pTick:'本当の答えの横の ✓ をタップしてください',
  ready:'✓ 準備OK', readyN:'{n}問中{k}問 準備OK', sendTo:'💌 {other} に送る →', sending:'送信中…',
  imgTitle:'プライベート画像（任意）', imgHelp:'プライベート画像を1枚添付できます。{other} はプレイ中は見られません。{n}問中{n}問の満点を取ったときだけ表示されます。ここではプレビューしません。',
  imgChoose:'🔒 画像を選ぶ', imgAttached:'🔒 プライベート画像が添付されています', imgRemove:'削除', imgWorking:'画像を準備中…',
  imgFileTooBig:'ファイルが大きすぎます（最大{mb}MB）。もっと小さい画像を選んでください。', imgTooBig:'縮小しても画像が大きすぎます。もっと小さい、またはシンプルな画像を選んでください。', imgBad:'このファイルを画像として読み込めませんでした。',
  sentTitle:'送信しました！💌', sentBody:'「{title}」は {other} を待っています。QYZ4Uを開けばすぐ表示されます。コピーや送信は不要です。',
  saved:'✓ {n}台のサーバーに保存しました', saving:'保存中…', shareStory:'📸 Instagramストーリーで共有', backScore:'スコアボードに戻る',
  quizzedYou:'{by} からクイズです！💘', playIntro:'「{title}」・{nq}。{by} が選んだ答えを選んでください。タップすると回答が確定します。', start:'スタート', loadingQuiz:'クイズを読み込み中…',
  qOfN:'第{i}問 / 全{n}問', score:'スコア {s}', correct:'正解！', notQuite:'おしい！{by} は「{ans}」を選びました', next:'次の質問 →', seeScore:'スコアを見る →',
  waitingPlay:'{who} のプレイを待っています。', youGot:'あなたの結果：', whoGot:'{who} の結果：', onTheirQuiz:'{by}のクイズ「{title}」', onYourQuiz:'あなたのクイズ「{title}」',
  shareScoreStory:'📸 スコアをInstagramストーリーで共有', myTurn:'私の番 – {other} にクイズを作る', makeAnother:'{other} にもう1つクイズを作る', scoreboardBtn:'スコアボード', back:'戻る',
  privHead:'🎁 あなただけへのプライベート画像：', privLoading:'🔒 プライベート画像を受信中…', privCleared:'🔒 プライベート画像はこのブラウザから消去されました。',
  synced:'同期済み・{total}台中{n}台のサーバー', connecting:'接続中…（オフラインでも動作し、復帰後に同期されます）',
  storyTook:'{to} が {by} のクイズに挑戦', storyMade:'{by} が {to} にクイズを作成', questionsWord:'問', perfect:'満点！', notBad:'なかなかやるね！', improve:'もう少し頑張ろう…',
  canGet:'{to} は {n} 問中 {n} 問正解できる？', storyScored:'{to} は {n} 問中 {s} 問正解', runningScore:'通算スコア', canBeat:'これを超えられる？💘', storyAlt:'ストーリー画像',
  shareTextScore:'{to} は {by} のクイズ「{title}」で {n} 問中 {s} 問正解！💘', shareTextQuiz:'{by} が {to} に {n} 問のクイズを作りました：「{title}」💘',
  igSheetTitle:'Instagramで共有', saveImg:'⬇️ 画像を保存', shareTextInstead:'🔗 テキストを共有する',
  igFine:'ウェブサイトからInstagramのストーリーに直接投稿することはできません。画像を保存（または長押し→「写真に保存」）してから、Instagram →ストーリーズ→カメラロールから選んでください。',
  copied:'コピーしました。どこにでも貼り付けられます', copyPrompt:'これをコピー：'
}},
ar:{ name:'العربية', dir:'rtl', s:{
  langLabel:'اللغة', loading:'جارٍ التحميل…', pairing:'جارٍ الاقتران…', close:'إغلاق', infoBtn:'ℹ️ معلومات', infoTitle:'معلومات',
  infoAbout:'QYZ4U اختبار للأزواج: تناوبا على إعداد اختبارات من 10 أسئلة عن أنفسكما وانظرا من يعرف الآخر أكثر. بلا حسابات ولا روابط – فقط اسماكما.',
  infoPrivTitle:'الصورة الخاصة',
  infoDisclaimer:'هذه الصورة الخاصة للعرض فقط خلال هذه الجلسة. يُرجى عدم تنزيلها أو التقاط لقطة شاشة للاحتفاظ بها أو تخزينها. يمسحها التطبيق من هذا المتصفح بعد عرضها وعند مغادرتك الصفحة، لكنه لا يستطيع منع لقطة الشاشة.',
  logoAria:'شعار QYZ4U: قلب يخترقه سهم كيوبيد',
  intro1:'اختبار الأزواج. تناوبا على إعداد اختبارات من 10 أسئلة عن أنفسكما وانظرا من يعرف الآخر أكثر.', intro2:'بلا روابط ولا تسجيل دخول – فقط اسماكما.',
  yourName:'اسمك', partnerName:'اسم شريكك', phMe:'مثال: Jacob', phOther:'مثال: Pami', pairBtn:'💞 اقترنا',
  pairHelp:'يفتح شريكك هذه الصفحة نفسها على هاتفه ويكتب الاسمين نفسيهما بالعكس. يطابقكما التطبيق تلقائيًا كزوج (لا يهم حجم الأحرف أو المسافات).',
  pairWarn:'تنبيه: أي شخص يكتب الاسمين نفسيهما بالضبط سيدخل اللعبة ذاتها، لذا لا تنشرا اسميكما الكاملين علنًا.',
  errBoth:'اكتب الاسمين.', errDiff:'يجب أن يكون الاسمان مختلفين.', switchConfirm:'تغيير الاسمين؟ ستبقى نتائجك محفوظة تحت الاسمين القديمين.',
  paired:'💞 <b>{me}</b> و<b>{other}</b> مقترنان', waiting:'⏳ <b>في انتظار {other}</b> للانضمام.',
  waitHelp:'اطلب من {other} فتح هذه الصفحة وكتابة <b>{other}</b> كاسمه و<b>{me}</b> كشريك. يمكنك إعداد اختبار الآن – سيكون في انتظاره.',
  madeYouQuiz:'🎯 أعدّ لك {by} اختبارًا!', nQuestions:'{n} سؤالًا', answeredSuffix:' · أُجيب عن {k}',
  carryOn:'متابعة', playNow:'العب الآن', makeQuiz:'✏️ أنشئ اختبارًا لـ {other}', yourQuizzes:'اختباراتك',
  theyGot:'حصل {who} على {score}', answering:'{who} يجيب الآن ({k}/{n})', waitingFor:'في انتظار {who}', shareIG:'مشاركة على إنستغرام',
  freshLeft:'تبقّى {left} من {total} سؤالًا جديدًا في البنك', switchNames:'تغيير الاسمين', privAttached:'🔒 تم إرفاق صورة خاصة',
  outOf:'{s} من {t}', sbOutOf:'من {t} · ', rounds:'{n} جولة',
  roundRow:'الجولة {i}: {to} على اختبار {by}', winning:'{who} يتقدم بفارق {d} 🏆', allSquare:'تعادل 🤝', noRounds:'لا توجد جولات بعد – أنشئ الاختبار الأول!',
  tagPlayful:'😜 مرحة', tagRomantic:'💕 رومانسية', mixPlayful:'😜 مرحة', mixBalanced:'⚖️ نصف ونصف', mixRomantic:'💕 رومانسية',
  newQuiz:'اختبار جديد', createSub:'من {me} إلى {other} · {nq} · 3 أو 4 خيارات لكل سؤال', quizTitle:'عنوان الاختبار', titleDefault:'ما مدى معرفتك بـ {me}؟ #{n}',
  autoGen:'إنشاء تلقائي', genBtn:'أنشئ 10 أسئلة', regenBtn:'إعادة الإنشاء – 10 جديدة',
  leftFresh:'تبقّى {left} من {total} سؤالًا جديدًا في البنك (لم يستخدمه أيٌّ منكما)',
  aboutYou:'الأسئلة عن <b>نفسك</b>. اضغط ✓ على <b>إجابتك الحقيقية</b> لكل سؤال. عدّل ما تشاء.',
  allUsed:'استُخدمت كل أسئلة البنك ({total}) في اختبارات سابقة ولن أكرر أيًّا منها. اكتب أسئلتك بنفسك أدناه.',
  onlyFresh:'تبقّى {n} من أسئلة البنك الجديدة فقط – اكتب الـ {m} الباقية بنفسك (دون تكرار).',
  mixLeans:'لا توجد أسئلة جديدة كافية من نوع واحد، لذا يميل المزيج إلى النوع الآخر.',
  questionN:'السؤال {i}', ideas:'💡 أفكار', noIdeas:'لا توجد أفكار جديدة.', lblQuestion:'السؤال', phQuestion:'اكتب سؤالًا عنك / عنّا',
  lblOptions:'الخيارات', phOption:'الخيار {j}', ariaTrue:'الإجابة الصحيحة {j}',
  pWrite:'اكتب السؤال', pUsed:'استُخدم في اختبار سابق – غيّره', pSame:'مطابق لسؤال آخر في هذا الاختبار',
  pFill:'املأ كل الخيارات ({n})', pTwoSame:'خياران متطابقان', pTick:'اضغط ✓ بجانب إجابتك الحقيقية',
  ready:'✓ جاهز', readyN:'{k} من {n} جاهزة', sendTo:'💌 أرسل إلى {other} ←', sending:'جارٍ الإرسال…',
  imgTitle:'صورة خاصة (اختياري)', imgHelp:'أرفق صورة خاصة واحدة. لا يستطيع {other} رؤيتها أثناء اللعب – تظهر فقط إذا حصل على {n} من {n} كاملة. لا تُعرض هنا معاينة لها.',
  imgChoose:'🔒 اختر صورة', imgAttached:'🔒 تم إرفاق صورة خاصة', imgRemove:'إزالة', imgWorking:'جارٍ تجهيز الصورة…',
  imgFileTooBig:'الملف كبير جدًا (الحد الأقصى {mb} ميغابايت). اختر صورة أصغر.', imgTooBig:'الصورة كبيرة جدًا حتى بعد تصغيرها. اختر صورة أصغر أو أبسط.', imgBad:'تعذّرت قراءة هذا الملف كصورة.',
  sentTitle:'تم الإرسال! 💌', sentBody:'«{title}» في انتظار {other}. سيراه فور فتح QYZ4U – لا حاجة للنسخ أو الإرسال.',
  saved:'✓ حُفظ على {n} من الخوادم', saving:'جارٍ الحفظ…', shareStory:'📸 مشاركة في ستوري إنستغرام', backScore:'العودة إلى لوحة النتائج',
  quizzedYou:'اختبرك {by}! 💘', playIntro:'«{title}» · {nq}. اختر الإجابة التي اختارها {by}. تُثبَّت كل إجابة عند الضغط عليها.', start:'ابدأ', loadingQuiz:'جارٍ تحميل الاختبار…',
  qOfN:'السؤال {i} من {n}', score:'النتيجة {s}', correct:'صحيح!', notQuite:'ليس تمامًا – اختار {by} «{ans}»', next:'السؤال التالي ←', seeScore:'عرض نتيجتي ←',
  waitingPlay:'في انتظار أن يلعب {who}.', youGot:'حصلت على', whoGot:'حصل {who} على', onTheirQuiz:'في اختبار {by} «{title}»', onYourQuiz:'في اختبارك «{title}»',
  shareScoreStory:'📸 مشاركة النتيجة في ستوري إنستغرام', myTurn:'دوري – أنشئ اختبارًا لـ {other}', makeAnother:'أنشئ اختبارًا آخر لـ {other}', scoreboardBtn:'لوحة النتائج', back:'رجوع',
  privHead:'🎁 صورة خاصة، لك وحدك:', privLoading:'🔒 صورتك الخاصة في الطريق…', privCleared:'🔒 تم مسح الصورة الخاصة من هذا المتصفح.',
  synced:'تمت المزامنة · {n} من {total} خوادم', connecting:'جارٍ الاتصال… (يعمل دون اتصال ويزامن عند العودة)',
  storyTook:'{to} خاض اختبار {by}', storyMade:'أعدّ {by} اختبارًا لـ {to}', questionsWord:'سؤالًا', perfect:'نتيجة كاملة!', notBad:'ليس سيئًا أبدًا!', improve:'يمكنك التحسّن…',
  canGet:'هل يحصل {to} على {n} من {n}؟', storyScored:'حصل {to} على {s} من {n}', runningScore:'النتيجة التراكمية', canBeat:'هل تستطيع التفوق عليها؟ 💘', storyAlt:'صورة الستوري',
  shareTextScore:'حصل {to} على {s} من {n} في اختبار {by} «{title}» 💘', shareTextQuiz:'أعدّ {by} لـ {to} اختبارًا من {n} سؤالًا: «{title}» 💘',
  igSheetTitle:'مشاركة على إنستغرام', saveImg:'⬇️ حفظ الصورة', shareTextInstead:'🔗 شارك النص بدلًا من ذلك',
  igFine:'لا تستطيع المواقع النشر مباشرة في ستوري إنستغرام. احفظ الصورة (أو اضغط مطولًا ← حفظ في الصور)، ثم افتح إنستغرام ← قصتك ← اخترها من ألبوم الكاميرا.',
  copied:'تم النسخ – الصقه في أي مكان', copyPrompt:'انسخ هذا:'
}}
};


/* ---- strings for the sections added later (menu, Behind the Curtain, funny round, puzzle): English only for now;
   other languages fall back to English until someone adds the same keys to their entry. "Behind the Curtain" is an untranslated section label. ---- */
Object.assign(I18N.en.s, {
  secMain:'Main quiz', secFun:'Funny round', secPuz:'Virtual puzzle', menuBtn:'Menu', menuTitle:'Choose a game', pendingBadge:'{n} waiting',
  menuMainDesc:'Take turns making 10-question quizzes about each other.',
  menuBtcDesc:'Naughtier, flirty questions for grown-ups – plus a private picture that only unlocks on a perfect 10 out of 10.',
  menuPuzDesc:'Send a photo as a 24-piece jumble. Your partner drags the pieces back together to reveal it.',
  menuFunDesc:'Ten silly, lighthearted questions: jokes, absurd scenarios, zero romance.',
  btcIntro:'Flirty, suggestive questions for couples (adults only, never explicit). Optionally attach one private picture – it stays hidden unless {other} scores a perfect {n} out of {n}.',
  funIntro:'Ten silly questions. Pick your real answer, then see how well {other} knows you.',
  tagSpicy:'🔥 spicy', tagSilly:'😂 silly', titleBtc:'Behind the Curtain #{n}', titleFun:'Silly round #{n}',
  puzIntro:'Pick a photo and it is cut into 24 shuffled pieces. {other} has to drag them back into place to reveal the picture. Only the pieces are shown, and only to {other}.',
  puzMake:'🧩 Make a puzzle for {other}', puzNewTitle:'New puzzle', puzNewHelp:"Choose one picture for {other}. It is cut into 24 pieces and shuffled. You won't see a preview here.",
  puzChoose:'🔒 Choose a picture', puzAttached:'🔒 Picture attached ({kb} KB) – it will be cut into 24 pieces', puzSend:'🧩 Send puzzle to {other}',
  puzYours:'Puzzles you sent', puzIncoming:'🧩 {by} sent you a puzzle!', puzSolve:'Solve it →', puzStart:'Start puzzle',
  puzStartHelp:'The picture can only be viewed once. It is cleared when you finish, leave this page or hide the tab, so stay on this screen until you are done.',
  puzWait:'Your puzzle is on its way…', puzCleared:"🔒 This puzzle has been cleared from this browser and can't be opened again.",
  puzDragHint:'Drag the pieces onto the board. {k} of {n} in the right place.', puzSolved:'🎉 Solved in {moves} moves ({time})!',
  puzStatusWait:'Waiting for {who} to solve it', puzStatusSolved:'✅ {who} solved it in {moves} moves ({time})',
  puzStatusLeft:'🚪 {who} left before finishing – the picture was cleared. Send a new puzzle to try again.'
});

/* ---- runtime ---- */
(function(){
  const KEY = 'qyz4u.lang';
  let cur = 'en';
  const pick = (L, k) => (L && L.s[k] !== undefined) ? L.s[k] : undefined;
  window.t = function(key, vars){
    const L = I18N[cur], E = I18N.en;
    let s;
    if(vars && typeof vars.n === 'number'){
      const pk = key + (vars.n === 1 ? '_one' : '_other');
      s = pick(L, pk); if(s === undefined) s = pick(L, key);
      if(s === undefined) s = pick(E, pk); if(s === undefined) s = pick(E, key);
    } else { s = pick(L, key); if(s === undefined) s = pick(E, key); }
    if(s === undefined) return key;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] !== undefined ? vars[k] : m) : s;
  };
  const escH = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  /* th(): like t() but HTML-escapes the variables (use when the result goes into innerHTML) */
  window.th = function(key, vars){ const e = {}; for(const k in (vars||{})) e[k] = typeof vars[k]==='number' ? vars[k] : escH(vars[k]); return t(key, vars ? e : vars); };
  window.curLang = () => cur;
  function applyStatic(){
    document.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  }
  function buildSelect(){
    const sel = document.getElementById('lang'); if(!sel) return;
    sel.innerHTML = Object.keys(I18N).map(c => `<option value="${c}" lang="${c}">${escH(I18N[c].name)}</option>`).join('');
    sel.value = cur;
    sel.onchange = () => setLang(sel.value);
  }
  window.setLang = function(code, silent){
    if(!I18N[code]) code = 'en';
    cur = code;
    try{ localStorage.setItem(KEY, code); }catch{}
    const d = document.documentElement; d.lang = code; d.dir = I18N[code].dir || 'ltr';
    const sel = document.getElementById('lang'); if(sel) sel.value = code;
    applyStatic();
    if(!silent) window.dispatchEvent(new Event('qyz-lang'));
  };
  /* initial language: saved choice, else the first supported browser language, else English */
  let start = 'en';
  try{ const s = localStorage.getItem(KEY); if(s && I18N[s]) start = s; else {
    for(const l of (navigator.languages || [navigator.language || 'en'])){ const b = String(l).toLowerCase().split('-')[0]; if(I18N[b]){ start = b; break; } } } }catch{}
  buildSelect(); setLang(start, true);
})();

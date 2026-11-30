(function () {
  const translations = {
    es: {
      "Choose your game.": "Elige tu juego.",
      "Seven board, card and puzzle games, playable right here from Playpager.": "Siete juegos de mesa, cartas y puzles de Playpager para jugar aquí.",
      "Ready, set, play.": "Preparados, listos, a jugar.",
      "Take on Bubble Shooter, Brick Breaker and 2048 from Tibo Games.": "Juega a Bubble Shooter, Brick Breaker y 2048 de Tibo Games.",
      "Back to home": "Volver al inicio",
      "More arcade games": "Más juegos arcade",
      "Action arcade": "Arcade de acción",
      "Board and card games": "Juegos de mesa y cartas",
      "Your next challenge": "Tu próximo desafío",
      "Seven games, one arcade": "Siete juegos, un arcade",
      "Choose a classic board game, a word puzzle, cards or falling blocks.": "Elige un juego de mesa clásico, palabras, cartas o bloques.",
      "Play in the page": "Juega en la página",
      "Pick your challenge": "Elige tu desafío",
      "Game": "Juego",
      "Load game": "Cargar juego",
      "Choose a game and press Load game. These are hosted by ": "Elige un juego y pulsa Cargar juego. Están alojados por ",
      " and require an internet connection. Loading another game ends the current session. Falling Cubes may ask you to rotate your phone.": " y requieren conexión a Internet. Cargar otro juego termina la partida actual. Falling Cubes puede pedirte que gires el teléfono.",
      "These games are hosted by ": "Estos juegos están alojados por ",
      " and require an internet connection. Loading another game ends the current session.": " y requieren conexión a Internet. Cargar otro juego termina la partida actual.",
      "If a game does not load, check your connection or ": "Si un juego no se carga, comprueba tu conexión o ",
      "open the selected game in a new tab": "abre el juego seleccionado en una pestaña nueva"
    },
    fr: {
      "Choose your game.": "Choisissez votre jeu.",
      "Seven board, card and puzzle games, playable right here from Playpager.": "Sept jeux de société, de cartes et de réflexion de Playpager à jouer ici.",
      "Ready, set, play.": "À vos marques, prêts, jouez.",
      "Take on Bubble Shooter, Brick Breaker and 2048 from Tibo Games.": "Jouez à Bubble Shooter, Brick Breaker et 2048 de Tibo Games.",
      "Back to home": "Retour à l'accueil",
      "More arcade games": "Plus de jeux d'arcade",
      "Action arcade": "Arcade d'action",
      "Board and card games": "Jeux de société et de cartes",
      "Your next challenge": "Votre prochain défi",
      "Seven games, one arcade": "Sept jeux, une arcade",
      "Choose a classic board game, a word puzzle, cards or falling blocks.": "Choisissez un jeu de société classique, de mots, de cartes ou de blocs.",
      "Play in the page": "Jouer sur cette page",
      "Pick your challenge": "Choisissez votre défi",
      "Game": "Jeu",
      "Load game": "Charger le jeu",
      "Choose a game and press Load game. These are hosted by ": "Choisissez un jeu et cliquez sur Charger le jeu. Ils sont hébergés par ",
      " and require an internet connection. Loading another game ends the current session. Falling Cubes may ask you to rotate your phone.": " et nécessitent une connexion Internet. Charger un autre jeu termine la partie en cours. Falling Cubes peut vous demander de tourner votre téléphone.",
      "These games are hosted by ": "Ces jeux sont hébergés par ",
      " and require an internet connection. Loading another game ends the current session.": " et nécessitent une connexion Internet. Charger un autre jeu termine la partie en cours.",
      "If a game does not load, check your connection or ": "Si un jeu ne se charge pas, vérifiez votre connexion ou ",
      "open the selected game in a new tab": "ouvrez le jeu sélectionné dans un nouvel onglet"
    }
  };
  const selector = document.getElementById("arcadeLanguage");
  const notice = document.getElementById("arcadeLanguageNotice");
  const status = document.getElementById("arcadeStatus") || document.getElementById("actionStatus");
  const items = Array.from(document.querySelectorAll("[data-arcade-i18n]")).map(function (element) {
    return { element: element, english: element.textContent };
  });

  function update() {
    const saved = localStorage.getItem("rgw_lang") || "en";
    const lang = saved === "es" || saved === "fr" ? saved : "en";
    selector.value = lang;
    items.forEach(function (item) {
      item.element.textContent = (translations[lang] && translations[lang][item.english]) || item.english;
    });
    const game = status.dataset.gameName;
    if (game) {
      status.textContent = lang === "es" ? "Cargando " + game + ". Haz clic dentro del juego para jugar."
        : lang === "fr" ? "Chargement de " + game + ". Cliquez dans le jeu pour jouer."
          : "Loading " + game + ". Click inside the game to play.";
    } else {
      status.textContent = lang === "es" ? "Aún no se ha cargado ningún juego."
        : lang === "fr" ? "Aucun jeu chargé pour le moment." : "No game loaded yet.";
    }
    notice.textContent = saved !== lang
      ? "This language is not available here yet; English is shown."
      : lang === "es" ? "Traducción parcial. Los juegos integrados usan su propio idioma."
        : lang === "fr" ? "Traduction partielle. Les jeux intégrés utilisent leur propre langue."
          : "Translations are partial. Embedded games use their own language.";
  }

  selector.addEventListener("change", function () {
    localStorage.setItem("rgw_lang", selector.value);
    update();
  });
  window.addEventListener("storage", function (event) {
    if (event.key === "rgw_lang") update();
  });
  window.updateArcadeLanguage = update;
  update();
})();

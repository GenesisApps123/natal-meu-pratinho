(() => {
  const screens = {
    home: document.getElementById("screen-home"),
    game: document.getElementById("screen-game"),
    end: document.getElementById("screen-end"),
  };

  function show(name) {
    Object.values(screens).forEach((el) => el.classList.remove("active"));
    screens[name].classList.add("active");
  }

  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const lanes = [canvas.width * 0.22, canvas.width * 0.5, canvas.width * 0.78];

  // Apenas a imagem de fundo
  const bgImg = new Image();
  bgImg.src = "assets/images/background.jpg";

  let raf = null;
  let game = null;
  let lastScore = 0;

  function startGame() {
    cancelAnimationFrame(raf);
    game = {
      lane: 1,
      lives: 3,
      score: 0,
      speed: 5.5,
      tick: 0,
      bgY: 0,
      items: [],
    };
    updateHud();
    show("game");
    loop();
  }

  function updateHud() {
    document.getElementById("hud-lives").textContent = "❤️".repeat(Math.max(0, game.lives)) || "💔";
    document.getElementById("hud-score").textContent = `${game.score} pts`;
  }

  function spawnItem() {
    const lane = Math.floor(Math.random() * 3);
    const roll = Math.random();
    let type = "gift";
    if (roll < 0.16) type = "snowman";
    else if (roll < 0.32) type = "tree";
    else if (roll < 0.48) type = "coin";
    game.items.push({ type, lane, y: -40 });
  }

  function loop() {
    game.tick += 1;
    game.speed = Math.min(11.5, 5.5 + game.tick * 0.003);
    game.bgY = (game.bgY + game.speed * 0.65) % canvas.height;

    if (game.tick % 40 === 0) spawnItem();

    if (bgImg.complete && bgImg.naturalWidth) {
      ctx.drawImage(bgImg, 0, game.bgY, canvas.width, canvas.height);
      ctx.drawImage(bgImg, 0, game.bgY - canvas.height, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = "#0f294a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Faixa central de corrida
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(canvas.width * 0.1, 0, canvas.width * 0.8, canvas.height);

    // Linhas divisórias sutis entre as 3 pistas
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.setLineDash([12, 12]);
    [canvas.width * 0.36, canvas.width * 0.64].forEach((lineX) => {
      ctx.beginPath();
      ctx.moveTo(lineX, 0);
      ctx.lineTo(lineX, canvas.height);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    const playerY = canvas.height - 135;

    const itemConfig = {
      gift: { emoji: "🎁", pts: 10, obstacle: false },
      coin: { emoji: "🪙", pts: 25, obstacle: false },
      snowman: { emoji: "⛄", pts: 0, obstacle: true },
      tree: { emoji: "🌲", pts: 0, obstacle: true },
    };

    for (let i = game.items.length - 1; i >= 0; i--) {
      const item = game.items[i];
      item.y += game.speed;
      const x = lanes[item.lane];
      const cfg = itemConfig[item.type];

      ctx.font = "40px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(cfg.emoji, x, item.y);

      if (item.lane === game.lane && Math.abs(item.y - playerY) < 40) {
        if (cfg.obstacle) {
          game.lives -= 1;
          updateHud();
          if (game.lives <= 0) {
            endGame();
            return;
          }
        } else {
          game.score += cfg.pts;
          updateHud();
        }
        game.items.splice(i, 1);
        continue;
      }

      if (item.y > canvas.height + 50) {
        game.items.splice(i, 1);
      }
    }

    // Papai Noel em emoji
    const px = lanes[game.lane];
    ctx.font = "50px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🎅", px, playerY);

    raf = requestAnimationFrame(loop);
  }

  function endGame() {
    cancelAnimationFrame(raf);
    lastScore = game.score;
    document.getElementById("final-score").textContent = lastScore;

    const phrase =
      lastScore >= 300
        ? "Mandou muito bem! Duvido alguém do grupo bater essa marca!"
        : lastScore >= 100
        ? "Boa entrega! Manda o desafio no grupo e vê quem faz mais!"
        : "Aquecimento natalino! Tenta de novo ou chama os amigos!";
    document.getElementById("viral-phrase").textContent = phrase;
    show("end");
  }

  function move(dir) {
    if (!game) return;
    game.lane = Math.max(0, Math.min(2, game.lane + dir));
  }

  function getInviteText(withScore) {
    const link = window.location.href;
    if (withScore) {
      return `Fiz ${lastScore} pontos em A Grande Entrega de Natal do Meu Pratinho! 🎅🎁 Quero ver você passar disso: ${link}`;
    }
    return `Olha esse joguinho de Natal do Meu Pratinho! 🎅🎁 Vem jogar e tentar bater minha pontuação: ${link}`;
  }

  async function shareText(text) {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (_) {}
    }
    navigator.clipboard?.writeText(text);
    alert("Texto copiado! Agora é só colar no WhatsApp ou redes sociais:\n\n" + text);
  }

  document.getElementById("btn-start").addEventListener("click", startGame);
  document.getElementById("btn-play-again").addEventListener("click", startGame);
  document.getElementById("btn-restart-top").addEventListener("click", startGame);
  document.getElementById("btn-back-home").addEventListener("click", () => show("home"));

  document.getElementById("btn-left").addEventListener("click", () => move(-1));
  document.getElementById("btn-right").addEventListener("click", () => move(1));

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") move(-1);
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") move(1);
  });

  let touchX = 0;
  canvas.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  canvas.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 25) move(dx > 0 ? 1 : -1);
  });

  document.getElementById("btn-share-home").addEventListener("click", () => shareText(getInviteText(false)));
  document.getElementById("btn-copy-share").addEventListener("click", () => shareText(getInviteText(true)));
  document.getElementById("btn-whatsapp").addEventListener("click", () => {
    const url = "https://wa.me/?text=" + encodeURIComponent(getInviteText(true));
    window.open(url, "_blank", "noopener");
  });
})();

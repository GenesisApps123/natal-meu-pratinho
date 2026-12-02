(() => {
  // Substitua pelo número do WhatsApp de pedidos (formato internacional: 55 + DDD + número)
  const WHATSAPP_PEDIDOS_NUMBER = "5511999999999";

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

  const bgImg = new Image();
  bgImg.src = "assets/images/background.jpg";

  let raf = null;
  let game = null;
  let lastScore = 0;
  let lastCouponCode = "";
  let lastCouponBlob = null;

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

    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(canvas.width * 0.1, 0, canvas.width * 0.8, canvas.height);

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

    const px = lanes[game.lane];
    ctx.font = "50px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🎅", px, playerY);

    raf = requestAnimationFrame(loop);
  }

  function generateCouponPng(score) {
    const code = "PRATINHO1-" + Math.floor(1000 + Math.random() * 9000);
    lastCouponCode = code;

    const c = document.createElement("canvas");
    c.width = 760;
    c.height = 420;
    const g = c.getContext("2d");

    // Fundo natalino em gradiente
    const grad = g.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, "#b91c1c");
    grad.addColorStop(1, "#7f1d1d");
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);

    // Borda dourada tracejada interna
    g.strokeStyle = "#facc15";
    g.lineWidth = 6;
    g.setLineDash([16, 10]);
    g.strokeRect(24, 24, c.width - 48, c.height - 48);
    g.setLineDash([]);

    g.fillStyle = "#fef08a";
    g.font = "bold 28px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("🎄 MEU PRATINHO — ESPECIAL DE NATAL 🎅", c.width / 2, 82);

    g.fillStyle = "#ffffff";
    g.font = "900 68px system-ui, sans-serif";
    g.fillText("CUPOM DE R$ 1,00", c.width / 2, 175);

    g.fillStyle = "#fde68a";
    g.font = "bold 26px system-ui, sans-serif";
    g.fillText(`Válido para usar no seu pedido • Pontuação: ${score} pts`, c.width / 2, 232);

    // Caixa do código do cupom
    g.fillStyle = "#0f172a";
    g.fillRect(c.width / 2 - 210, 265, 420, 62);
    g.strokeStyle = "#facc15";
    g.lineWidth = 3;
    g.strokeRect(c.width / 2 - 210, 265, 420, 62);

    g.fillStyle = "#facc15";
    g.font = "bold 32px monospace";
    g.fillText(code, c.width / 2, 306);

    g.fillStyle = "#fef9c3";
    g.font = "600 20px system-ui, sans-serif";
    g.fillText("Envie este cupom no WhatsApp do Meu Pratinho ao fazer seu pedido!", c.width / 2, 368);

    const pngUrl = c.toDataURL("image/png");
    const imgEl = document.getElementById("coupon-png-img");
    const dlEl = document.getElementById("btn-download-coupon");
    imgEl.src = pngUrl;
    dlEl.href = pngUrl;
    dlEl.download = `cupom-1-real-${code.toLowerCase()}.png`;

    c.toBlob((blob) => {
      lastCouponBlob = blob;
    }, "image/png");
  }

  function endGame() {
    cancelAnimationFrame(raf);
    lastScore = game.score;
    document.getElementById("final-score").textContent = lastScore;

    const phrase =
      lastScore >= 300
        ? "Mandou muito bem! Pegou seu cupom de R$ 1,00 e pode desafiar a galera!"
        : lastScore >= 100
        ? "Boa entrega! Cupom de R$ 1,00 liberado para o seu pedido!"
        : "Cupom de R$ 1,00 garantido! Jogue de novo ou chame os amigos!";
    document.getElementById("viral-phrase").textContent = phrase;

    generateCouponPng(lastScore);
    show("end");
  }

  function move(dir) {
    if (!game) return;
    game.lane = Math.max(0, Math.min(2, game.lane + dir));
  }

  function getChallengeText(withScore) {
    const link = window.location.href;
    if (withScore) {
      return `Fiz ${lastScore} pontos em A Grande Entrega de Natal do Meu Pratinho! 🎅🎁 Quero ver você passar disso: ${link}`;
    }
    return `Olha esse joguinho de Natal do Meu Pratinho! 🎅🎁 Vem jogar e tentar bater minha pontuação: ${link}`;
  }

  function getOrderCouponText() {
    return `Olá Meu Pratinho! Ganhei o Cupom de R$ 1,00 (${lastCouponCode}) fazendo ${lastScore} pontos no jogo de Natal e quero usar no meu pedido! 🎅🍽️`;
  }

  async function shareText(text) {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (_) {}
    }
    navigator.clipboard?.writeText(text);
    alert("Texto copiado! Agora é só colar onde quiser:\n\n" + text);
  }

  async function sendCouponToOrderWhatsApp() {
    const message = getOrderCouponText();

    // Em celulares compatíveis, tenta compartilhar o arquivo PNG junto com o texto
    if (lastCouponBlob && navigator.canShare && navigator.share) {
      const file = new File([lastCouponBlob], `${lastCouponCode.toLowerCase()}.png`, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: "Cupom de R$ 1,00 — Meu Pratinho",
            text: message,
            files: [file],
          });
          return;
        } catch (_) {}
      }
    }

    // Abre o WhatsApp direto para o número de pedidos com a mensagem do cupom
    const cleanPhone = WHATSAPP_PEDIDOS_NUMBER.replace(/\D/g, "");
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener");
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

  document.getElementById("btn-share-home").addEventListener("click", () => shareText(getChallengeText(false)));
  document.getElementById("btn-copy-share").addEventListener("click", () => shareText(getChallengeText(true)));

  // Abre apenas o WhatsApp para escolher quem desafiar (sem número fixo de pedidos)
  document.getElementById("btn-whatsapp").addEventListener("click", () => {
    const url = "https://wa.me/?text=" + encodeURIComponent(getChallengeText(true));
    window.open(url, "_blank", "noopener");
  });

  // Envia o cupom para o WhatsApp de pedidos
  document.getElementById("btn-send-coupon-order").addEventListener("click", sendCouponToOrderWhatsApp);
})();

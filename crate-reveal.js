(function () {
  const style = document.createElement('style');
  style.textContent = `
    .crate-reveal{width:min(420px,90vw);box-sizing:border-box;border:1px solid #ffd47c;border-radius:20px;padding:24px;text-align:center;color:#fff4d7;background:radial-gradient(circle at 50% 20%,#745630,#201b31 70%);box-shadow:0 20px 70px #000b}
    .crate-reveal::backdrop{background:rgba(3,8,19,.85)}
    .crate-reveal.tier-high{border-color:#8cdfff;box-shadow:0 0 40px #64cfff80,0 20px 70px #000b}
    .crate-reveal.tier-secret{border-color:#ffd47c;box-shadow:0 0 55px #ffbd4a99,0 20px 70px #000b}
    .crate-reveal-icon{display:block;font-size:72px;animation:crate-reveal-shake .7s ease-in-out infinite}
    .crate-reveal.opened .crate-reveal-icon{animation:crate-reveal-pop .5s ease-out both}
    .crate-reveal-reward{font-size:1.15rem;font-weight:bold;color:#b9ffe4;overflow-wrap:anywhere}
    .crate-reveal button{margin-top:12px}
    @keyframes crate-reveal-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-9deg) scale(1.05)}75%{transform:rotate(9deg) scale(1.05)}}
    @keyframes crate-reveal-pop{0%{transform:scale(.8)}60%{transform:scale(1.25) rotate(8deg)}100%{transform:scale(1)}}
    @media(prefers-reduced-motion:reduce){.crate-reveal-icon,.crate-reveal.opened .crate-reveal-icon{animation:none}}
  `;
  document.head.appendChild(style);

  window.showCrateReveal = function (result) {
    return new Promise(function (resolve) {
      const dialog = document.createElement('dialog');
      dialog.className = 'crate-reveal';
      if (result.cinematicTier === 'high' || result.cinematicTier === 'secret') dialog.classList.add('tier-' + result.cinematicTier);
      dialog.setAttribute('aria-labelledby', 'crate-reveal-title');
      dialog.innerHTML = '<span class="crate-reveal-icon" aria-hidden="true">📦</span><h2 id="crate-reveal-title">Opening your crate</h2><p class="crate-reveal-status" role="status">Rolling your reward...</p><p class="crate-reveal-reward"></p><button class="btn" type="button" disabled>Continue</button>';
      document.body.appendChild(dialog);
      const button = dialog.querySelector('button');
      dialog.addEventListener('cancel', function (event) {
        if (button.disabled) event.preventDefault();
      });
      dialog.addEventListener('close', function () {
        dialog.remove();
        resolve();
      });
      button.addEventListener('click', function () { dialog.close(); });
      dialog.showModal();
      const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000;
      window.setTimeout(function () {
        dialog.classList.add('opened');
        dialog.querySelector('.crate-reveal-icon').textContent = '✨';
        dialog.querySelector('#crate-reveal-title').textContent = 'Reward unlocked!';
        const rarity = result.rewardKind === 'divine' ? 'divine' : result.rewardRarity;
        dialog.querySelector('.crate-reveal-status').textContent = rarity ? 'Rarity: ' + rarity : 'Your reward is ready.';
        dialog.querySelector('.crate-reveal-reward').textContent = result.reward || result.message || 'Reward received';
        button.disabled = false;
        button.focus();
      }, delay);
    });
  };
})();

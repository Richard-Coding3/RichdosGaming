(function () {
  window.createRoomScoreboard = function (game, room, rows, getScore, interval) {
    let pending = null;
    let ended = false;

    async function sync() {
      const submitted = await RGW.submitRoomScore(game, getScore(), room);
      if (!submitted || !submitted.ok) {
        rows.textContent = 'Score not synced: ' + (submitted && (submitted.message || submitted.error) || 'server unavailable');
        return;
      }
      const board = await RGW.getRoomLeaderboard(game, room);
      if (!board || !board.ok) {
        rows.textContent = 'Leaderboard unavailable: ' + (board && (board.message || board.error) || 'server unavailable');
        return;
      }
      rows.replaceChildren();
      if (!board.scores.length) {
        const item = document.createElement('li');
        item.textContent = 'Waiting for players...';
        rows.appendChild(item);
        return;
      }
      board.scores.slice(0, 8).forEach(function (entry) {
        const item = document.createElement('li');
        item.textContent = entry.username + ': ' + entry.score;
        rows.appendChild(item);
      });
    }

    function startSync() {
      if (pending) return pending;
      pending = sync().catch(function (error) {
        console.error('Room score sync failed:', error);
        rows.textContent = 'Score sync failed. Check your connection and try again.';
      }).finally(function () { pending = null; });
      return pending;
    }

    const timer = setInterval(function () { if (!ended) startSync(); }, interval);
    startSync();
    return {
      async finish() {
        ended = true;
        clearInterval(timer);
        if (pending) await pending;
        await startSync();
      }
    };
  };
})();

      const response = await fetch(`${SUPA_URL}/rest/v1/rpc/ac3d_tracking`, {
        method: 'POST', headers: {...headers, 'Content-Type':'application/json'},
        body: JSON.stringify({code:token}), cache:'no-store', referrerPolicy:'no-referrer'
      });
      if (!response.ok) throw new Error('network');
      const cmd = response.status === 204 ? null : await response.json();
      if (!cmd) {
        result.innerHTML = '<div class="suivi-not-found"><p>Aucune commande trouvée pour ce code.<br>Vérifie le code et réessaie.</p></div>';
        return;
      }
      result.innerHTML = renderResult(cmd, cmd.items);

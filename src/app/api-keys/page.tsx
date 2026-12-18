'use client';

import { useEffect, useState, useTransition } from 'react';
import { genererApiKey, revoquerApiKey, listerApiKeys } from './actions';

type ApiKey = {
  id: string;
  nom: string;
  key_preview: string;
  active: boolean;
  created_at: string;
};

export default function ApiKeysPage() {
  const [keys, setKeys]       = useState<ApiKey[]>([]);
  const [nom, setNom]         = useState('');
  const [newKey, setNewKey]   = useState<string | null>(null);
  const [copied, setCopied]   = useState(false);
  const [pending, startTransition] = useTransition();

  async function reload() {
    const data = await listerApiKeys();
    setKeys(data);
  }

  useEffect(() => { reload(); }, []);

  async function handleGenerer(e: React.FormEvent) {
    e.preventDefault();
    if (!nom.trim()) return;
    startTransition(async () => {
      const key = await genererApiKey(nom.trim());
      setNewKey(key);
      setNom('');
      reload();
    });
  }

  async function handleRevoquer(id: string) {
    if (!confirm('Révoquer cette clé ? L\'application externe n\'aura plus accès.')) return;
    startTransition(async () => {
      await revoquerApiKey(id);
      reload();
    });
  }

  function handleCopy() {
    if (!newKey) return;
    navigator.clipboard.writeText(newKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Clés API</h1>
        <p className="text-muted text-sm mt-1">Accès en lecture pour les applications externes (ex: app client).</p>
      </div>

      {/* Alerte clé générée */}
      {newKey && (
        <div className="bg-green-900/30 border border-green-700 rounded-xl p-4 space-y-3">
          <p className="text-green-400 text-sm font-semibold">Clé générée — copiez-la maintenant, elle ne sera plus affichée.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-black/40 text-green-300 text-xs px-3 py-2 rounded-lg font-mono break-all">{newKey}</code>
            <button onClick={handleCopy}
              className="px-3 py-2 text-xs rounded-lg bg-green-700 hover:bg-green-600 text-white transition-colors whitespace-nowrap">
              {copied ? 'Copié !' : 'Copier'}
            </button>
          </div>
          <button onClick={() => setNewKey(null)} className="text-xs text-green-500 hover:text-green-300">Fermer</button>
        </div>
      )}

      {/* Formulaire nouvelle clé */}
      <form onSubmit={handleGenerer} className="bg-surface border border-border rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-white">Générer une nouvelle clé</h2>
        <div className="flex gap-3">
          <input
            value={nom}
            onChange={e => setNom(e.target.value)}
            placeholder="Nom (ex: App client mobile)"
            className="flex-1 bg-bg border border-border rounded-lg px-3 py-2 text-sm text-white placeholder-muted outline-none focus:border-accent"
          />
          <button type="submit" disabled={!nom.trim() || pending}
            className="px-4 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-40">
            Générer
          </button>
        </div>
      </form>

      {/* Liste des clés */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wider">Clés existantes</h2>
        {keys.length === 0 ? (
          <p className="text-muted text-sm">Aucune clé créée.</p>
        ) : (
          keys.map(k => (
            <div key={k.id} className="bg-surface border border-border rounded-xl px-4 py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">{k.nom}</p>
                <p className="text-xs text-muted font-mono mt-0.5">{k.key_preview}</p>
                <p className="text-xs text-muted mt-0.5">Créée le {new Date(k.created_at).toLocaleDateString('fr-CA')}</p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${k.active ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400'}`}>
                  {k.active ? 'Active' : 'Révoquée'}
                </span>
                {k.active && (
                  <button onClick={() => handleRevoquer(k.id)}
                    className="text-xs px-3 py-1.5 rounded-lg border border-red-800 text-red-400 hover:bg-red-900/30 transition-colors">
                    Révoquer
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Doc rapide pour le dev */}
      <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">Documentation pour le développeur</h2>
        <div className="space-y-3 text-xs text-muted font-mono">
          <div>
            <p className="text-white mb-1">Trouver un client par email :</p>
            <pre className="bg-black/40 rounded-lg p-3 text-green-300 overflow-x-auto whitespace-pre-wrap">{`POST https://alexcraft3d.vercel.app/api/v1/client/lookup
Headers: { "X-API-Key": "votre-clé" }
Body:    { "email": "client@exemple.com" }`}</pre>
          </div>
          <div>
            <p className="text-white mb-1">Détail d'une commande :</p>
            <pre className="bg-black/40 rounded-lg p-3 text-green-300 overflow-x-auto whitespace-pre-wrap">{`GET https://alexcraft3d.vercel.app/api/v1/commande/{id}
Headers: { "X-API-Key": "votre-clé" }`}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}

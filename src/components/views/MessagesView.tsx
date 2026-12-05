import React, { useMemo, useState } from 'react';
import { Send, Users, UserCheck } from 'lucide-react';
import type { ChatMessage, UserRole } from '../../types/clinixos';

interface MessagesViewProps {
  messages: ChatMessage[];
  role: UserRole;
  onSendMessage: (payload: {
    channel: 'diffusion' | 'reception';
    category: string;
    content: string;
  }) => Promise<void>;
}

const QUICK_TEMPLATES: Array<{ label: string; category: string }> = [
  { label: 'Ne pas payer ce patient', category: 'Alerte' },
  { label: 'Faire une réduction de 50 %', category: 'Rapide' },
  { label: "J'ai besoin de vous, pouvez-vous venir ?", category: 'Alerte' },
  { label: 'Le patient est arrivé', category: 'RDV' },
  { label: 'Faites patienter le patient svp', category: 'Rapide' },
  { label: 'Rappeler ce patient', category: 'RDV' },
];

export const MessagesView: React.FC<MessagesViewProps> = ({
  messages,
  role,
  onSendMessage,
}) => {
  const [channel, setChannel] = useState<'diffusion' | 'reception'>('reception');
  const [categoryFilter, setCategoryFilter] = useState<'Tous' | 'Message' | 'Alerte' | 'RDV' | 'Rapide'>('Tous');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const filteredMessages = useMemo(() => {
    return messages.filter((m) => {
      if (m.channel !== channel) return false;
      if (categoryFilter !== 'Tous' && m.category !== categoryFilter) return false;
      return true;
    });
  }, [messages, channel, categoryFilter]);

  const handleSend = async (content: string, cat = 'Message') => {
    if (!content.trim()) return;
    setSending(true);
    try {
      await onSendMessage({ channel, category: cat, content: content.trim() });
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Messages
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Chat interne du cabinet — fonctionne hors ligne et en réseau local.
        </p>
      </div>

      {/* 2-Column Chat Layout matching video 01:07 */}
      <div className="grid min-h-[540px] grid-cols-1 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
        {/* Conversations List */}
        <div className="border-b border-slate-100 p-3 lg:col-span-4 lg:border-b-0 lg:border-r dark:border-slate-800">
          <div className="mb-2 px-2 text-xs font-semibold text-slate-400">Conversations</div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setChannel('diffusion')}
              className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors ${
                channel === 'diffusion'
                  ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/50 dark:text-blue-300'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold">Tous (diffusion)</div>
                <div className="text-[11px] text-slate-400">Messages visibles par toute l&apos;équipe</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setChannel('reception')}
              className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors ${
                channel === 'reception'
                  ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/50 dark:text-blue-300'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold">Réception</div>
                <div className="text-[11px] text-slate-400">
                  {role === 'medecin' ? 'Secrétaire · Accueil' : 'Médecin · Cabinet'}
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Message Thread */}
        <div className="flex flex-col justify-between lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 dark:border-slate-800">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {channel === 'diffusion' ? 'Tous (diffusion)' : 'Réception'}
              </div>
              <div className="text-[11px] text-slate-400">Canal interne sécurisé</div>
            </div>

            <div className="flex items-center gap-1 text-[11px]">
              {(['Tous', 'Message', 'Alerte', 'RDV', 'Rapide'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {filteredMessages.length === 0 ? (
              <p className="py-12 text-center text-xs text-slate-400">
                Aucun message dans ce canal.
              </p>
            ) : (
              filteredMessages.map((m) => {
                const isMine = m.senderRole === role;
                return (
                  <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-xs ${
                        isMine
                          ? 'bg-[#2563EB] text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <div className="mb-0.5 flex items-center gap-2 text-[10px] opacity-75">
                        <span className="font-semibold">{m.senderName}</span>
                        <span>·</span>
                        <span>{m.category}</span>
                      </div>
                      <p>{m.content}</p>
                      <div className="mt-1 text-right font-mono-tabular text-[10px] opacity-70">
                        {m.timestamp}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Templates + Input */}
          <div className="border-t border-slate-100 p-4 space-y-3 dark:border-slate-800">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => handleSend(tpl.label, tpl.category)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(draft, 'Message');
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Écrivez votre message... (Entrée pour envoyer)"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Envoyer
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

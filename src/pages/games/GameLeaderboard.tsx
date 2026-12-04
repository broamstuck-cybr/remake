import { Trophy, Medal } from "@phosphor-icons/react";
import { getGameScores, getStudentSession, type GameScoreEntry } from "../../lib/storage";

export interface GameLeaderboardProps {
  game: GameScoreEntry["game"];
  title: string;
  refreshKey?: number;
}

export function GameLeaderboard({ game, title, refreshKey = 0 }: GameLeaderboardProps) {
  const player = getStudentSession().name;
  const entries = getGameScores(game)
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  void refreshKey;

  return (
    <section aria-label={title} className="glass-tray">
      <div className="glass-core p-4 md:p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy size={20} weight="duotone" className="text-[var(--accent)]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[var(--fg)]">{title}</h2>
          </div>
          <span className="text-xs font-medium text-[var(--fg-dim)]">Top 10</span>
        </div>

        {entries.length === 0 ? (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-5 text-center text-sm text-[var(--fg-muted)]">
            Chưa có lượt chơi nào được lưu. Hoàn thành một lượt để ghi tên lên bảng xếp hạng.
          </p>
        ) : (
          <ol className="space-y-2">
            {entries.map((entry, idx) => {
              const isMe = entry.player === player;
              return (
                <li
                  key={`${entry.player}-${entry.score}-${entry.date}-${idx}`}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${
                    idx === 0
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`tabular-nums inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        idx < 3
                          ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                          : "bg-[var(--surface-raised)] text-[var(--fg-muted)]"
                      }`}
                    >
                      {idx < 3 ? <Medal size={14} weight="fill" aria-hidden="true" /> : idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--fg)]">
                        {entry.player}
                        {isMe ? " (Bạn)" : ""}
                      </p>
                      <p className="text-xs text-[var(--fg-dim)]">{entry.date}</p>
                    </div>
                  </div>
                  <span className="tabular-nums shrink-0 text-right text-xs font-bold text-[var(--fg)] md:text-sm">
                    {entry.metric}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

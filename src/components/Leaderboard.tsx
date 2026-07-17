interface Participant {
  id: string;
  displayName: string;
  totalScore: number;
}

interface LeaderboardProps {
  items: Participant[];
  title?: string;
  highlightId?: string;
  compact?: boolean;
}

function rankClass(index: number) {
  if (index === 0) return 'gold';
  if (index === 1) return 'silver';
  if (index === 2) return 'bronze';
  return '';
}

export function Leaderboard({ items, title = 'Лидерборд', highlightId, compact }: LeaderboardProps) {
  return (
    <div className="card" style={{ maxWidth: compact ? undefined : 500, margin: compact ? 0 : '2rem auto' }}>
      <h2 style={{ textAlign: compact ? 'left' : 'center', marginBottom: compact ? '0.75rem' : '1.5rem' }}>
        {title}
      </h2>
      {items.length === 0 ? (
        <p className="muted">Пока нет участников</p>
      ) : (
        items.map((p, i) => (
          <div
            key={p.id}
            className="leaderboard-item"
            style={highlightId === p.id ? { background: '#EEF2FF', borderRadius: 8 } : undefined}
          >
            <span className={`rank ${rankClass(i)}`}>{i + 1}</span>
            <span>{p.displayName}{highlightId === p.id ? ' (вы)' : ''}</span>
            <span className="score">{p.totalScore}</span>
          </div>
        ))
      )}
    </div>
  );
}

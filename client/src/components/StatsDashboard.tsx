import { useEffect, useState } from 'react';
import { fetchAbStats, type AbStats } from '../lib/api';

interface StatsDashboardProps {
  onClose: () => void;
}

export function StatsDashboard({ onClose }: StatsDashboardProps) {
  const [stats, setStats] = useState<AbStats[]>([]);
  const [experiment, setExperiment] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAbStats()
      .then((data) => {
        setStats(data.stats);
        setExperiment(data.experiment);
      })
      .catch(() => setError('Could not load experiment data'))
      .finally(() => setLoading(false));
  }, []);

  const control = stats.find((s) => s.variant === 'control');
  const variant = stats.find((s) => s.variant === 'variant');
  const lift =
    control && variant && control.completion_rate > 0
      ? Math.round(((variant.completion_rate - control.completion_rate) / control.completion_rate) * 100)
      : null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="stats-title">
      <div className="modal">
        <div className="modal-header">
          <h2 id="stats-title">A/B Experiment: {experiment || 'tile_animation'}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {loading && <p>Loading stats…</p>}
        {error && <p className="error">{error}</p>}

        {!loading && !error && (
          <>
            <p className="experiment-desc">
              <strong>Control</strong>: static tile reveal &nbsp;|&nbsp;
              <strong>Variant</strong>: animated tile flip
            </p>

            <div className="stats-grid">
              {stats.map((s) => (
                <div key={s.variant} className={`stat-card stat-${s.variant}`}>
                  <h3>{s.variant === 'control' ? 'Control (Static)' : 'Variant (Animated)'}</h3>
                  <dl>
                    <div>
                      <dt>Sessions</dt>
                      <dd>{s.sessions}</dd>
                    </div>
                    <div>
                      <dt>Completions</dt>
                      <dd>{s.completions}</dd>
                    </div>
                    <div>
                      <dt>Completion Rate</dt>
                      <dd>{s.completion_rate}%</dd>
                    </div>
                    <div>
                      <dt>Avg Guesses (Wins)</dt>
                      <dd>{s.avg_guesses_on_win}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>

            {lift !== null && (
              <p className="lift-summary" role="status">
                Variant shows a <strong>{lift > 0 ? '+' : ''}{lift}%</strong> completion rate
                {lift > 0 ? ' lift' : ' change'} vs control.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import React from 'react';

export default function TaskOverview({ stats, activeStatus, onSelectStatus }) {
  const cards = [
    { key: '', label: 'All Tasks', value: stats.total },
    { key: 'pending', label: 'Pending', value: stats.pending },
    { key: 'upcoming', label: 'Upcoming', value: stats.upcoming },
    { key: 'overdue', label: 'Overdue', value: stats.overdue, overdue: true },
    { key: 'completed', label: 'Completed', value: stats.completed },
  ];

  return (
    <section className="overview-grid" aria-label="Task overview">
      {cards.map((card) => (
        <button
          key={card.label}
          type="button"
          className={`overview-card${card.overdue ? ' overdue' : ''}${
            activeStatus === card.key ? ' active' : ''
          }`}
          onClick={() => onSelectStatus(card.key)}
        >
          <div className="overview-label">{card.label}</div>
          <div className="overview-value">{card.value}</div>
        </button>
      ))}
    </section>
  );
}

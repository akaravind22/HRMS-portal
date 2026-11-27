import React from 'react';

export const StatCard = ({ title, value, subtext, icon: Icon, color = 'var(--primary)', bg = 'var(--primary-light)' }) => {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-title">{title}</div>
        <div className="stat-value">{value}</div>
        {subtext && <div className="stat-subtext">{subtext}</div>}
      </div>
      {Icon && (
        <div className="stat-icon-wrapper" style={{ backgroundColor: bg, color }}>
          <Icon size={22} />
        </div>
      )}
    </div>
  );
};

export default StatCard;

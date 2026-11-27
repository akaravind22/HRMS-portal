import React from 'react';

export const Loading = ({ text = 'Loading data...' }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '4rem 1rem',
        color: 'var(--neutral-500)'
      }}
    >
      <div className="spinner" style={{ width: '32px', height: '32px', marginBottom: '1rem' }}></div>
      <p style={{ fontSize: '0.875rem', fontWeight: 500 }}>{text}</p>
    </div>
  );
};

export default Loading;

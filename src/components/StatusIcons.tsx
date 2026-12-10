import React from 'react';

/** Native iOS cellular signal: four rounded bars of rising height. */
export const SignalIcon: React.FC<{ bars?: number }> = ({ bars = 4 }) => (
  <svg width="18" height="12" viewBox="0 0 18 12" fill="none" aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <rect
        key={i}
        x={i * 4.7}
        y={9 - i * 3}
        width="3.2"
        height={3 + i * 3}
        rx="1"
        fill="#fff"
        opacity={i < bars ? 1 : 0.3}
      />
    ))}
  </svg>
);

/** Native iOS Wi-Fi: three filled concentric wedges. */
export const WifiIcon: React.FC = () => (
  <svg width="17" height="12" viewBox="0 0 17 12" fill="none" aria-hidden="true">
    <path
      d="M8.5 2.3c2.4 0 4.6.9 6.3 2.5.1.1.3.1.4 0l.9-.9c.1-.1.1-.3 0-.4C14 1.5 11.4.4 8.5.4S3 1.5.9 3.5c-.1.1-.1.3 0 .4l.9.9c.1.1.3.1.4 0 1.7-1.6 3.9-2.5 6.3-2.5Z"
      fill="#fff"
    />
    <path
      d="M8.5 6c1.4 0 2.6.5 3.6 1.4.1.1.3.1.4 0l.9-.9c.1-.1.1-.3 0-.4A7.3 7.3 0 0 0 8.5 4.1c-1.9 0-3.700.7-4.900 2-.1.1-.1.3 0 .4l.9.9c.1.1.3.1.4 0 1-.9 2.200-1.400 3.600-1.400Z"
      fill="#fff"
    />
    <path
      d="M10.700 8.400a.3.3 0 0 0 0-.4 3.200 3.200 0 0 0-4.400 0 .3.3 0 0 0 0 .4l1.900 1.900c.1.1.3.1.4 0l2.100-1.900Z"
      fill="#fff"
    />
  </svg>
);

/** Native iOS battery: translucent shell, rounded fill, terminal cap. */
export const BatteryIcon: React.FC<{ level?: number }> = ({ level = 100 }) => {
  const w = Math.max(0, Math.min(100, level)) * 0.19;
  return (
    <svg width="27" height="13" viewBox="0 0 27 13" fill="none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="22" height="12" rx="3.8" stroke="#fff" strokeOpacity="0.4" />
      <rect x="2.2" y="2.2" width={w} height="8.6" rx="2.3" fill={level <= 20 ? '#ff453a' : '#fff'} />
      <path d="M24.2 4.4v4.2c.9-.3 1.6-1.200 1.600-2.100s-.7-1.800-1.600-2.100Z" fill="#fff" fillOpacity="0.45" />
    </svg>
  );
};

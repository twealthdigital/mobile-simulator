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
        fill="currentColor"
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
      fill="currentColor"
    />
    <path
      d="M8.5 6c1.4 0 2.6.5 3.6 1.4.1.1.3.1.4 0l.9-.9c.1-.1.1-.3 0-.4A7.3 7.3 0 0 0 8.5 4.1c-1.9 0-3.700.7-4.900 2-.1.1-.1.3 0 .4l.9.9c.1.1.3.1.4 0 1-.9 2.200-1.400 3.600-1.400Z"
      fill="currentColor"
    />
    <path
      d="M10.700 8.400a.3.3 0 0 0 0-.4 3.200 3.200 0 0 0-4.400 0 .3.3 0 0 0 0 .4l1.900 1.900c.1.1.3.1.4 0l2.100-1.900Z"
      fill="currentColor"
    />
  </svg>
);

/** Native iOS battery: translucent shell, rounded fill, terminal cap. */
export const BatteryIcon: React.FC<{ level?: number }> = ({ level = 100 }) => {
  const w = Math.max(0, Math.min(100, level)) * 0.19;
  return (
    <svg width="27" height="13" viewBox="0 0 27 13" fill="none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="22" height="12" rx="3.8" stroke="currentColor" strokeOpacity="0.4" />
      <rect x="2.2" y="2.2" width={w} height="8.6" rx="2.3" fill={level <= 20 ? '#ff453a' : 'currentColor'} />
      <path d="M24.2 4.4v4.2c.9-.3 1.6-1.200 1.600-2.100s-.7-1.800-1.600-2.100Z" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
};

/** One UI style battery: slim horizontal pill with the percentage beside it. */
export const SamsungBattery: React.FC<{ level?: number }> = ({ level = 100 }) => (
  <span className="flex items-center gap-[3px]">
    <svg width="22" height="11" viewBox="0 0 22 11" fill="none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="19" height="10" rx="3" stroke="currentColor" strokeOpacity="0.55" />
      <rect x="2" y="2" width={(level / 100) * 16} height="7" rx="1.8" fill="currentColor" />
      <rect x="20.2" y="3.6" width="1.4" height="3.8" rx="0.7" fill="currentColor" fillOpacity="0.55" />
    </svg>
    <span className="text-[11px] font-medium leading-none">{level}%</span>
  </span>
);

/** One UI Wi-Fi fan. */
export const SamsungWifi: React.FC = () => (
  <svg width="15" height="12" viewBox="0 0 15 12" fill="none" aria-hidden="true">
    <path d="M7.5 11.2 0.6 4.2a9.700 9.700 0 0 1 13.800 0L7.500 11.200Z" fill="currentColor" />
  </svg>
);

/** One UI signal: tapering wedge. */
export const SamsungSignal: React.FC = () => (
  <svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden="true">
    <path d="M13.500 1v10.500H1.200L13.500 1Z" fill="currentColor" />
  </svg>
);

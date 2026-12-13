import { useEffect, useState } from 'react';
import { getInitials } from '../utils/format';

interface PlayerAvatarProps {
  name: string;
  src?: string | null;
  country?: string;
  cappedStatus?: string;
  className?: string;
  initialsClassName?: string;
  metaClassName?: string;
}

export function PlayerAvatar({
  name,
  src,
  country,
  cappedStatus,
  className = 'w-full h-full object-cover object-top',
  initialsClassName = 'text-2xl',
  metaClassName = 'text-[11px]',
}: PlayerAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-dark-surface-container text-dark-on-surface p-2 text-center">
        <span className={`font-headline font-bold text-dark-primary ${initialsClassName}`}>
          {getInitials(name)}
        </span>
        {(country || cappedStatus) && (
          <span className={`font-mono text-dark-on-surface-variant ${metaClassName}`}>
            {[country?.toUpperCase(), cappedStatus?.toUpperCase()].filter(Boolean).join(' · ')}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

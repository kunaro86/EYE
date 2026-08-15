import { formatTime } from '../domain/timer';

interface TimerDisplayProps {
  ms: number;
  className?: string;
}

export function TimerDisplay({ ms, className }: TimerDisplayProps) {
  return <span className={className}>{formatTime(ms)}</span>;
}

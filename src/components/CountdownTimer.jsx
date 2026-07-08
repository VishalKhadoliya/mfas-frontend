import React, { useState, useEffect } from 'react';

export default function CountdownTimer({ expiresAt, status }) {
  const calculateTimeLeft = () => {
    if (status !== 'Pending') return 0;
    const difference = +new Date(expiresAt) - +new Date();
    return difference > 0 ? Math.floor(difference / 1000) : 0;
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  useEffect(() => {
    if (status !== 'Pending' || timeLeft <= 0) return;

    const interval = setInterval(() => {
      const remaining = calculateTimeLeft();
      setTimeLeft(remaining);
      if (remaining <= 0) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, status, timeLeft]);

  if (status !== 'Pending') return <span className="text-gray-400">—</span>;
  if (timeLeft <= 0) return <span className="text-red-500 font-medium">Expired</span>;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <span className="text-amber-600 font-mono font-medium">
      {minutes}:{seconds < 10 ? `0${seconds}` : seconds} mins
    </span>
  );
}
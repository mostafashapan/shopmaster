import { useState, useEffect } from 'react';

const GUEST_ID_PREFIX = 'temp_';
const GUEST_EXPIRY_HOURS = 4;

export const useTempUser = () => {
  const [tempUserId, setTempUserId] = useState(null);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    const initTempUser = () => {
      const storedUserId = localStorage.getItem('UserId');
      const storedTimestamp = localStorage.getItem('UserTimestamp');
      const storedToken = localStorage.getItem('UserToken');

      // If user is authenticated, don't use temp user
      if (storedToken && storedUserId && !storedUserId.startsWith(GUEST_ID_PREFIX)) {
        setIsGuest(false);
        setTempUserId(null);
        return;
      }

      const now = Date.now();
      const fourHoursAgo = now - (GUEST_EXPIRY_HOURS * 60 * 60 * 1000);

      // Check if we have a valid guest user
      if (storedUserId && storedUserId.startsWith(GUEST_ID_PREFIX) && storedTimestamp) {
        const timestamp = parseInt(storedTimestamp);

        if (timestamp > fourHoursAgo) {
          // Valid guest user exists
          setTempUserId(storedUserId);
          setIsGuest(true);
          return;
        } else {
          // Guest user expired, remove old data
          localStorage.removeItem('UserId');
          localStorage.removeItem('UserTimestamp');
        }
      }

      // Create new guest user
      const newTempId = `${GUEST_ID_PREFIX}${Math.random().toString(36).substr(2, 9)}${Date.now().toString(36)}`;
      localStorage.setItem('UserId', newTempId);
      localStorage.setItem('UserTimestamp', now.toString());

      setTempUserId(newTempId);
      setIsGuest(true);
    };

    initTempUser();
  }, []);

  const refreshTempUser = () => {
    const newTempId = `${GUEST_ID_PREFIX}${Math.random().toString(36).substr(2, 9)}${Date.now().toString(36)}`;
    const now = Date.now();

    localStorage.setItem('UserId', newTempId);
    localStorage.setItem('UserTimestamp', now.toString());

    setTempUserId(newTempId);
    return newTempId;
  };

  const clearTempUser = () => {
    localStorage.removeItem('UserId');
    localStorage.removeItem('UserTimestamp');
    setTempUserId(null);
    setIsGuest(false);
  };

  return {
    tempUserId,
    isGuest,
    refreshTempUser,
    clearTempUser,
  };
};

import React, { useEffect, useRef } from 'react';
import { useAuth } from '../../services/context/AuthContext';
import { useToast } from './ToastContainer';

const SessionWarning = () => {
  const { showSessionWarning, extendSession, dismissSessionWarning } = useAuth();
  const { warning } = useToast();
  const toastIdRef = useRef(null);

  useEffect(() => {
    if (showSessionWarning) {
      toastIdRef.current = warning(
        'Your session will expire in 2 minutes. Would you like to extend it?',
        55000 // Show for 55 seconds (almost the full 1 minute warning period)
      );
    } else if (toastIdRef.current) {
      // If session warning is dismissed, we don't need to manually close the toast
      // as it will auto-close after the duration
      toastIdRef.current = null;
    }

    return () => {
      // Cleanup function - no need to manually close toast here
    };
  }, [showSessionWarning, warning]);

  // This component no longer renders anything visible since we're using toast notifications
  return null;
};

export default SessionWarning;



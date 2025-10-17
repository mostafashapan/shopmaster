import React, { useState, useEffect } from 'react';

const Toast = ({ message, type = 'info', duration = 5000, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    // Trigger entrance animation
    setTimeout(() => setIsVisible(true), 10);

    // Auto close after duration
    const timer = setTimeout(() => {
      handleClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration]);

  const handleClose = () => {
    setIsLeaving(true);
    setTimeout(() => {
      setIsVisible(false);
      onClose && onClose();
    }, 300); // Match the CSS transition duration
  };

  const getToastStyles = () => {
    const baseStyles = {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      padding: '16px 24px',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      zIndex: 1000,
      maxWidth: '400px',
      minWidth: '300px',
      cursor: 'pointer',
      transform: isVisible && !isLeaving ? 'translateX(0)' : 'translateX(100%)',
      opacity: isVisible && !isLeaving ? 1 : 0,
      transition: 'all 0.3s ease-in-out',
    };

    switch (type) {
      case 'success':
        return {
          ...baseStyles,
          backgroundColor: '#d4edda',
          border: '1px solid #c3e6cb',
          color: '#155724',
        };
      case 'error':
        return {
          ...baseStyles,
          backgroundColor: '#f8d7da',
          border: '1px solid #f5c6cb',
          color: '#721c24',
        };
      case 'warning':
        return {
          ...baseStyles,
          backgroundColor: '#fff3cd',
          border: '1px solid #ffeaa7',
          color: '#856404',
        };
      default: // info
        return {
          ...baseStyles,
          backgroundColor: '#d1ecf1',
          border: '1px solid #bee5eb',
          color: '#0c5460',
        };
    }
  };

  return (
    <div style={getToastStyles()} onClick={handleClose}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ flex: 1 }}>{message}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleClose();
          }}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '18px',
            cursor: 'pointer',
            color: 'inherit',
            marginLeft: '12px',
            opacity: 0.7,
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default Toast;


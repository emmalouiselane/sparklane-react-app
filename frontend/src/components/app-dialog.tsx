import React from 'react';
import { Modal } from 'react-bootstrap';

import '../assets/styles/app-dialog.css';

interface AppDialogProps {
  children: React.ReactNode;
  contentClassName: string;
  labelledBy: string;
  onClose: () => void;
  dismissible?: boolean;
  maxWidth?: number;
}

export default function AppDialog({
  children,
  contentClassName,
  labelledBy,
  onClose,
  dismissible = true,
  maxWidth = 760,
}: AppDialogProps) {
  return (
    <Modal
      show
      centered
      animation={false}
      onHide={onClose}
      keyboard={dismissible}
      backdrop={dismissible ? true : 'static'}
      aria-labelledby={labelledBy}
      className="app-dialog"
      dialogClassName="app-dialog-shell"
      contentClassName={contentClassName}
      style={{ '--app-dialog-width': `${maxWidth}px` } as React.CSSProperties}
    >
      {children}
    </Modal>
  );
}

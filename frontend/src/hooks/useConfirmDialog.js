import { useState } from 'react';

export const useConfirmDialog = () => {
  const [dialog, setDialog] = useState({
    open: false,
    title: 'Confirm',
    message: 'Are you sure?',
    onConfirm: null,
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    severity: 'warning',
    confirmColor: 'error'
  });

  const showConfirm = (options) => {
    return new Promise((resolve) => {
      setDialog({
        open: true,
        title: options.title || 'Confirm',
        message: options.message || 'Are you sure?',
        onConfirm: () => {
          resolve(true);
          setDialog(prev => ({ ...prev, open: false }));
        },
        onCancel: () => {
          resolve(false);
          setDialog(prev => ({ ...prev, open: false }));
        },
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        severity: options.severity || 'warning',
        confirmColor: options.confirmColor || 'error'
      });
    });
  };

  const closeDialog = () => {
    setDialog(prev => ({ ...prev, open: false }));
  };

  return {
    dialog,
    showConfirm,
    closeDialog,
    DialogComponent: () => (
      <ConfirmDialog
        open={dialog.open}
        title={dialog.title}
        message={dialog.message}
        onConfirm={dialog.onConfirm}
        onCancel={dialog.onCancel || closeDialog}
        confirmText={dialog.confirmText}
        cancelText={dialog.cancelText}
        severity={dialog.severity}
        confirmColor={dialog.confirmColor}
      />
    )
  };
};
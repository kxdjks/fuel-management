import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton
} from '@mui/material';
import { 
  Warning as WarningIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Error as ErrorIcon,
  Info as InfoIcon
} from '@mui/icons-material';

const ConfirmDialog = ({ 
  open, 
  title, 
  message, 
  onConfirm, 
  onCancel, 
  confirmText = 'Confirm', 
  cancelText = 'Cancel', 
  severity = 'warning',
  icon = null,
  confirmColor = 'error'
}) => {
  const getIcon = () => {
    if (icon) return icon;
    switch(severity) {
      case 'error': return <ErrorIcon sx={{ fontSize: 48, color: '#f44336' }} />;
      case 'warning': return <WarningIcon sx={{ fontSize: 48, color: '#ff9800' }} />;
      case 'info': return <InfoIcon sx={{ fontSize: 48, color: '#2196f3' }} />;
      default: return <WarningIcon sx={{ fontSize: 48, color: '#ff9800' }} />;
    }
  };

  const getColors = () => {
    switch(severity) {
      case 'error': return { bg: '#ffebee', border: '#f44336', iconColor: '#f44336' };
      case 'warning': return { bg: '#fff3e0', border: '#ff9800', iconColor: '#ff9800' };
      case 'info': return { bg: '#e3f2fd', border: '#2196f3', iconColor: '#2196f3' };
      default: return { bg: '#fff3e0', border: '#ff9800', iconColor: '#ff9800' };
    }
  };

  const colors = getColors();

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '16px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          overflow: 'hidden',
        }
      }}
      BackdropProps={{
        sx: {
          backgroundColor: 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(4px)',
        }
      }}
    >
      {/* Header with icon */}
      <Box sx={{ 
        p: 3,
        pb: 2,
        bgcolor: colors.bg,
        borderBottom: `3px solid ${colors.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {getIcon()}
          <Typography variant="h5" sx={{ ml: 2, fontWeight: 600 }}>
            {title}
          </Typography>
        </Box>
        <IconButton onClick={onCancel} size="small">
          <CloseIcon />
        </IconButton>
      </Box>

      {/* Content */}
      <DialogContent sx={{ pt: 4, pb: 2 }}>
        <DialogContentText sx={{ 
          fontSize: '16px', 
          color: '#333',
          lineHeight: 1.6,
          textAlign: 'center'
        }}>
          {message}
        </DialogContentText>
      </DialogContent>

      {/* Actions */}
      <DialogActions sx={{ p: 3, pt: 2, gap: 1 }}>
        <Button 
          onClick={onCancel}
          variant="outlined"
          sx={{ 
            borderRadius: '8px',
            textTransform: 'none',
            px: 4,
            py: 1,
            fontWeight: 600,
            borderColor: '#ddd',
            color: '#666',
            '&:hover': {
              borderColor: '#999',
              bgcolor: '#f5f5f5'
            }
          }}
        >
          {cancelText}
        </Button>
        <Button 
          onClick={onConfirm}
          variant="contained"
          color={confirmColor}
          sx={{ 
            borderRadius: '8px',
            textTransform: 'none',
            px: 4,
            py: 1,
            fontWeight: 600,
            boxShadow: `0 4px 12px ${confirmColor === 'error' ? 'rgba(244,67,54,0.3)' : 'rgba(255,152,0,0.3)'}`,
            '&:hover': {
              boxShadow: `0 6px 20px ${confirmColor === 'error' ? 'rgba(244,67,54,0.4)' : 'rgba(255,152,0,0.4)'}`,
            }
          }}
        >
          {confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmDialog;
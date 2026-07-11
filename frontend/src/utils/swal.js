import Swal from 'sweetalert2';

/**
 * Central SweetAlert2 helpers so every save/update/delete flow in the app
 * shows the same popup instead of each page configuring Swal itself.
 */

// Shared compact sizing so popups stay small instead of Swal's large default.
const COMPACT = {
  width: '20rem',
  padding: '1rem 1.25rem 1.25rem',
  customClass: { popup: 'aps-swal' },
};

export function alertSuccess(message, title = 'Success') {
  return Swal.fire({
    ...COMPACT,
    icon: 'success',
    title,
    text: message,
    confirmButtonColor: '#0d6efd',
    timer: 2000,
    timerProgressBar: true,
  });
}

export function alertError(message, title = 'Error') {
  return Swal.fire({
    ...COMPACT,
    icon: 'error',
    title,
    text: message,
    confirmButtonColor: '#0d6efd',
  });
}

export async function confirmAction({
  title = 'Are you sure?',
  text = '',
  icon = 'warning',
  confirmButtonText = 'Yes',
  cancelButtonText = 'Cancel',
} = {}) {
  const result = await Swal.fire({
    ...COMPACT,
    icon,
    title,
    text,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    confirmButtonColor: '#dc3545',
    cancelButtonColor: '#6c757d',
    reverseButtons: true,
  });
  return result.isConfirmed;
}

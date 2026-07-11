import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { alertSuccess } from '../../utils/swal';
import authService from '../../services/authService';
import { resetPasswordSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';
import FormInput from '../../components/ui/FormInput';
import Button from '../../components/ui/Button';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: yupResolver(resetPasswordSchema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await authService.resetPassword({ ...values, token, email });
      await alertSuccess('Password reset successfully. Please sign in.');
      navigate('/login', { replace: true });
    } catch (error) {
      const fieldErrors = extractValidationErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) =>
        setError(field === 'email' ? 'password' : field, { type: 'server', message })
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!token || !email) {
    return (
      <div className="text-center">
        <div className="text-danger mb-3">
          <i className="bi bi-exclamation-triangle fs-1" />
        </div>
        <h2 className="h5 fw-bold">Invalid reset link</h2>
        <p className="text-muted small">This password reset link is invalid or has expired.</p>
        <Link to="/forgot-password" className="btn btn-outline-primary w-100 mt-2">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <>
      <h2 className="h5 fw-bold mb-1">Reset password</h2>
      <p className="text-muted small mb-4">
        Choose a new password for <strong>{email}</strong>.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput
          label="New password"
          type="password"
          required
          autoComplete="new-password"
          error={errors.password}
          {...register('password')}
        />
        <FormInput
          label="Confirm new password"
          type="password"
          required
          autoComplete="new-password"
          error={errors.password_confirmation}
          {...register('password_confirmation')}
        />
        <Button type="submit" className="w-100" loading={submitting}>
          Reset password
        </Button>
      </form>

      <div className="text-center mt-3">
        <Link to="/login" className="small text-decoration-none">
          <i className="bi bi-arrow-left me-1" /> Back to sign in
        </Link>
      </div>
    </>
  );
}

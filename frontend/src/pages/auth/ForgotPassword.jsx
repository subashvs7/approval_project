import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link } from 'react-router-dom';
import authService from '../../services/authService';
import { forgotPasswordSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';
import FormInput from '../../components/ui/FormInput';
import Button from '../../components/ui/Button';

export default function ForgotPassword() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: yupResolver(forgotPasswordSchema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await authService.forgotPassword(values);
      setSent(true);
    } catch (error) {
      const fieldErrors = extractValidationErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) =>
        setError(field, { type: 'server', message })
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="text-success mb-3">
          <i className="bi bi-envelope-check fs-1" />
        </div>
        <h2 className="h5 fw-bold">Check your email</h2>
        <p className="text-muted small">
          If an account exists for that address, a password reset link has been sent.
        </p>
        <Link to="/login" className="btn btn-outline-primary w-100 mt-2">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <h2 className="h5 fw-bold mb-1">Forgot password</h2>
      <p className="text-muted small mb-4">
        Enter your email and we'll send you a reset link.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput
          label="Email address"
          type="email"
          required
          placeholder="you@company.com"
          error={errors.email}
          {...register('email')}
        />
        <Button type="submit" className="w-100" loading={submitting}>
          Send reset link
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

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import useAuth from '../../hooks/useAuth';
import { loginSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';
import FormInput from '../../components/ui/FormInput';
import Button from '../../components/ui/Button';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: yupResolver(loginSchema), defaultValues: { remember: false } });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name}!`);
      const dest = location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    } catch (error) {
      const fieldErrors = extractValidationErrors(error);
      if (Object.keys(fieldErrors).length) {
        Object.entries(fieldErrors).forEach(([field, message]) =>
          setError(field, { type: 'server', message })
        );
      } else if (!error.response) {
        // network error already toasted by interceptor
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h2 className="h5 fw-bold mb-1">Sign in</h2>
      <p className="text-muted small mb-4">Enter your credentials to continue.</p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormInput
          label="Email address"
          type="email"
          required
          placeholder="you@company.com"
          autoComplete="username"
          error={errors.email}
          {...register('email')}
        />

        <div className="mb-3">
          <div className="d-flex justify-content-between">
            <label className="form-label fw-semibold">
              Password<span className="text-danger ms-1">*</span>
            </label>
            <Link to="/forgot-password" className="small text-decoration-none">
              Forgot password?
            </Link>
          </div>
          <div className="input-group">
            <input
              type={showPassword ? 'text' : 'password'}
              className={`form-control ${errors.password ? 'is-invalid' : ''}`}
              placeholder="••••••••"
              autoComplete="current-password"
              {...register('password')}
            />
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setShowPassword((s) => !s)}
              tabIndex={-1}
            >
              <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
            </button>
            {errors.password && (
              <div className="invalid-feedback d-block">{errors.password.message}</div>
            )}
          </div>
        </div>

        <div className="form-check mb-3">
          <input className="form-check-input" type="checkbox" id="remember" {...register('remember')} />
          <label className="form-check-label small" htmlFor="remember">
            Remember me
          </label>
        </div>

        <Button type="submit" className="w-100" loading={submitting}>
          Sign in
        </Button>
      </form>

      <div className="alert alert-light border mt-4 mb-0 small">
        <strong>Demo account:</strong> admin@approval.test / Password@123
      </div>
    </>
  );
}

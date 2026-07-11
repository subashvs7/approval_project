import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { alertSuccess } from '../utils/swal';
import authService from '../services/authService';
import { changePasswordSchema } from '../utils/validators';
import { extractValidationErrors } from '../services/api';
import FormInput from '../components/ui/FormInput';
import Button from '../components/ui/Button';

export default function ChangePassword() {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: yupResolver(changePasswordSchema) });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      await authService.changePassword(values);
      reset();
      await alertSuccess('Password changed successfully.');
    } catch (error) {
      const fieldErrors = extractValidationErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) =>
        setError(field, { type: 'server', message })
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="row">
      <div className="col-lg-6">
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white fw-semibold">Change Password</div>
          <div className="card-body">
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FormInput
                label="Current password"
                type="password"
                required
                autoComplete="current-password"
                error={errors.current_password}
                {...register('current_password')}
              />
              <FormInput
                label="New password"
                type="password"
                required
                autoComplete="new-password"
                hint="Min 8 chars with upper, lower and a number."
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
              <Button type="submit" loading={submitting} icon="bi-shield-lock">
                Update password
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

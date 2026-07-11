import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { alertSuccess } from '../utils/swal';
import useAuth from '../hooks/useAuth';
import authService from '../services/authService';
import { profileSchema } from '../utils/validators';
import { extractValidationErrors } from '../services/api';
import FormInput from '../components/ui/FormInput';
import Button from '../components/ui/Button';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      gender: user?.gender || '',
      date_of_birth: user?.date_of_birth || '',
      address: user?.address || '',
    },
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const updated = await authService.updateProfile(values);
      setUser(updated);
      await alertSuccess('Profile updated successfully.');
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
      <div className="col-lg-8">
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white fw-semibold">My Profile</div>
          <div className="card-body">
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="row">
                <div className="col-md-6">
                  <FormInput label="Full name" required error={errors.name} {...register('name')} />
                </div>
                <div className="col-md-6">
                  <FormInput label="Email" type="email" required error={errors.email} {...register('email')} />
                </div>
                <div className="col-md-6">
                  <FormInput label="Phone" error={errors.phone} {...register('phone')} />
                </div>
                <div className="col-md-6">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Gender</label>
                    <select className={`form-select ${errors.gender ? 'is-invalid' : ''}`} {...register('gender')}>
                      <option value="">Select...</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    {errors.gender && <div className="invalid-feedback">{errors.gender.message}</div>}
                  </div>
                </div>
                <div className="col-md-6">
                  <FormInput
                    label="Date of birth"
                    type="date"
                    error={errors.date_of_birth}
                    {...register('date_of_birth')}
                  />
                </div>
                <div className="col-12">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Address</label>
                    <textarea
                      className={`form-control ${errors.address ? 'is-invalid' : ''}`}
                      rows={3}
                      {...register('address')}
                    />
                    {errors.address && <div className="invalid-feedback">{errors.address.message}</div>}
                  </div>
                </div>
              </div>
              <Button type="submit" loading={submitting} icon="bi-save">
                Save changes
              </Button>
            </form>
          </div>
        </div>
      </div>

      <div className="col-lg-4">
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center">
            <span
              className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center fw-bold mb-3"
              style={{ width: 80, height: 80, fontSize: 28 }}
            >
              {(user?.name || '?')
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </span>
            <h5 className="fw-bold mb-0">{user?.name}</h5>
            <p className="text-muted small mb-2">{user?.email}</p>
            <span className="badge bg-primary-subtle text-primary">{user?.role?.name}</span>
            <hr />
            <dl className="row small mb-0 text-start">
              <dt className="col-6 text-muted">Employee Code</dt>
              <dd className="col-6">{user?.employee_code || '—'}</dd>
              <dt className="col-6 text-muted">Status</dt>
              <dd className="col-6">{user?.status === 1 ? 'Active' : 'Inactive'}</dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

import * as yup from 'yup';

const optionalAmount = yup
  .string()
  .nullable()
  .transform((v) => (v === '' ? null : v))
  .matches(/^\d+(\.\d{1,2})?$/, { excludeEmptyString: true, message: 'Enter a valid amount' });

const strongPassword = yup
  .string()
  .required('Password is required')
  .min(8, 'Password must be at least 8 characters')
  .matches(/[a-z]/, 'Must contain a lowercase letter')
  .matches(/[A-Z]/, 'Must contain an uppercase letter')
  .matches(/[0-9]/, 'Must contain a number');

export const loginSchema = yup.object({
  email: yup.string().required('Email is required').email('Enter a valid email'),
  password: yup.string().required('Password is required'),
  remember: yup.boolean(),
});

export const forgotPasswordSchema = yup.object({
  email: yup.string().required('Email is required').email('Enter a valid email'),
});

export const resetPasswordSchema = yup.object({
  password: strongPassword,
  password_confirmation: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords do not match'),
});

export const changePasswordSchema = yup.object({
  current_password: yup.string().required('Current password is required'),
  password: strongPassword.notOneOf(
    [yup.ref('current_password')],
    'New password must differ from the current password'
  ),
  password_confirmation: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords do not match'),
});

/* ------------------------------------------------------- Organisation masters */

const code = yup
  .string()
  .required('Code is required')
  .max(50, 'Code must be at most 50 characters');

const name150 = yup.string().required('Name is required').max(150);

export const companySchema = yup.object({
  name: name150,
  // Company code is auto-generated server-side; not a form input.
  email: yup.string().nullable().email('Enter a valid email'),
  phone: yup.string().nullable().max(30),
  website: yup.string().nullable().max(255),
  tax_number: yup.string().nullable().max(50),
  address: yup.string().nullable().max(1000),
  city: yup.string().nullable().max(100),
  state: yup.string().nullable().max(100),
  country: yup.string().nullable().max(100),
  pincode: yup.string().nullable().max(20),
  status: yup.number().oneOf([0, 1]),
});

export const branchSchema = yup.object({
  company_id: yup.string().required('Company is required'),
  name: name150,
  code: yup.string().nullable().max(50, 'Code must be at most 50 characters'),
  email: yup.string().nullable().email('Enter a valid email'),
  phone: yup.string().nullable().max(30),
  is_head_office: yup.boolean(),
  address: yup.string().nullable().max(1000),
  city: yup.string().nullable().max(100),
  state: yup.string().nullable().max(100),
  country: yup.string().nullable().max(100),
  pincode: yup.string().nullable().max(20),
  status: yup.number().oneOf([0, 1]),
});

export const departmentSchema = yup.object({
  company_id: yup.string().required('Company is required'),
  branch_id: yup.string().nullable(),
  name: name150,
  code: yup.string().nullable().max(50, 'Code must be at most 50 characters'),
  description: yup.string().nullable().max(255),
  status: yup.number().oneOf([0, 1]),
});

export const designationSchema = yup.object({
  company_id: yup.string().nullable(),
  department_id: yup.string().nullable(),
  name: name150,
  code: yup.string().nullable().max(50, 'Code must be at most 50 characters'),
  level: yup
    .number()
    .typeError('Level must be a number')
    .integer('Level must be a whole number')
    .min(1)
    .max(99),
  approval_limit: optionalAmount,
  description: yup.string().nullable().max(255),
  status: yup.number().oneOf([0, 1]),
});

/* ------------------------------------------------- Dynamic approval config */

export const approvalCategorySchema = yup.object({
  name: yup.string().required('Name is required').max(120),
  code: yup.string().nullable().max(50, 'Code must be at most 50 characters'),
  description: yup.string().nullable().max(255),
  status: yup.number().oneOf([0, 1]),
});

export const approvalTypeSchema = yup.object({
  approval_category_id: yup.string().nullable(),
  name: yup.string().required('Name is required').max(120),
  code: yup.string().nullable().max(50, 'Code must be at most 50 characters'),
  description: yup.string().nullable().max(255),
  requires_amount: yup.boolean(),
  icon: yup.string().nullable().max(60),
  status: yup.number().oneOf([0, 1]),
});

export const workflowSchema = yup.object({
  approval_type_id: yup.string().required('Approval type is required'),
  name: yup.string().required('Name is required').max(150),
  description: yup.string().nullable().max(255),
  min_amount: optionalAmount,
  max_amount: optionalAmount,
  is_default: yup.boolean(),
  status: yup.number().oneOf([0, 1]),
  steps: yup
    .array()
    .of(
      yup.object({
        name: yup.string().required('Step name is required').max(150),
        approver_type: yup
          .string()
          .required('Approver type is required')
          .oneOf(['reporting_manager', 'role', 'designation', 'user', 'escalate_by_limit']),
        approver_id: yup.string().when('approver_type', {
          is: (t) => t && t !== 'reporting_manager' && t !== 'escalate_by_limit',
          then: (s) => s.required('Select an approver'),
          otherwise: (s) => s.nullable(),
        }),
      })
    )
    .min(1, 'Add at least one approval step'),
});

export const roleSchema = yup.object({
  name: yup.string().required('Name is required').max(100),
  slug: yup.string().nullable().max(100),
  description: yup.string().nullable().max(255),
  status: yup.number().oneOf([0, 1]),
});

export const notificationTemplateSchema = yup.object({
  code: yup.string().required('Code is required').max(80),
  name: yup.string().required('Name is required').max(150),
  channel: yup.string().required('Channel is required').oneOf(['in_app', 'email', 'both']),
  subject: yup.string().required('Subject is required').max(255),
  body: yup.string().required('Body is required').max(5000),
  status: yup.number().oneOf([0, 1]),
});

/* ------------------------------------------------------------- Requests */

export const makeRequestSchema = (requiresAmount = false) =>
  yup.object({
    approval_type_id: yup.string().required('Approval type is required'),
    title: yup.string().required('Title is required').max(200),
    description: yup.string().nullable().max(5000),
    priority: yup.string().oneOf(['low', 'medium', 'high']),
    amount: requiresAmount
      ? yup
          .string()
          .required('Amount is required for this approval type')
          .matches(/^\d+(\.\d{1,2})?$/, 'Enter a valid amount')
      : yup
          .string()
          .nullable()
          .transform((v) => (v === '' ? null : v))
          .matches(/^\d+(\.\d{1,2})?$/, { excludeEmptyString: true, message: 'Enter a valid amount' }),
  });

/**
 * Employee schema. On edit, the password is optional (blank keeps the
 * existing one) but still strength-checked when provided.
 */
export const makeEmployeeSchema = (isEdit = false) => {
  const optionalPassword = yup
    .string()
    .transform((v) => (v === '' ? undefined : v))
    .notRequired()
    .min(8, 'Password must be at least 8 characters')
    .matches(/[a-z]/, 'Must contain a lowercase letter')
    .matches(/[A-Z]/, 'Must contain an uppercase letter')
    .matches(/[0-9]/, 'Must contain a number');

  return yup.object({
    name: yup.string().required('Name is required').max(255),
    email: yup.string().required('Email is required').email('Enter a valid email'),
    employee_code: yup.string().nullable().max(50),
    password: isEdit ? optionalPassword : strongPassword,
    password_confirmation: yup
      .string()
      .transform((v) => (v === '' ? undefined : v))
      .when('password', {
        is: (v) => Boolean(v),
        then: (s) =>
          s.required('Please confirm the password').oneOf([yup.ref('password')], 'Passwords do not match'),
        otherwise: (s) => s.notRequired(),
      }),
    phone: yup.string().nullable().max(30),
    gender: yup.string().nullable().oneOf(['male', 'female', 'other', '', null]),
    date_of_birth: yup.string().nullable(),
    joining_date: yup.string().nullable(),
    address: yup.string().nullable().max(1000),
    company_id: yup.string().nullable(),
    branch_id: yup.string().nullable(),
    department_id: yup.string().nullable(),
    designation_id: yup.string().nullable(),
    role_id: yup.string().required('Role is required'),
    reporting_manager_id: yup.string().nullable(),
    status: yup.number().oneOf([0, 1]),
  });
};

export const profileSchema = yup.object({
  name: yup.string().required('Name is required').max(255),
  email: yup.string().required('Email is required').email('Enter a valid email'),
  phone: yup.string().nullable().max(30),
  gender: yup.string().nullable().oneOf(['male', 'female', 'other', '', null]),
  date_of_birth: yup.string().nullable(),
  address: yup.string().nullable().max(1000),
});

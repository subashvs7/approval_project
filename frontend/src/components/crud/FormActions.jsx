import Button from '../ui/Button';

/**
 * Shared submit/cancel footer for modal forms.
 */
export default function FormActions({ onCancel, saving, submitLabel = 'Save' }) {
  return (
    <div className="d-flex justify-content-end gap-2 pt-2 border-top mt-2">
      <Button variant="light" type="button" onClick={onCancel} disabled={saving}>
        Cancel
      </Button>
      <Button variant="primary" type="submit" loading={saving} icon="bi-check-lg">
        {submitLabel}
      </Button>
    </div>
  );
}

import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import FormSelect from '../ui/FormSelect';
import useOptions from '../../hooks/useOptions';
import lookupService from '../../services/lookupService';

const CONFIG = {
  approve: { title: 'Approve Request', variant: 'success', remarksRequired: false, needsUser: false, label: 'Approve' },
  reject: { title: 'Reject Request', variant: 'danger', remarksRequired: true, needsUser: false, label: 'Reject' },
  return: { title: 'Return to Requester', variant: 'info', remarksRequired: true, needsUser: false, label: 'Return' },
  forward: { title: 'Forward Request', variant: 'primary', remarksRequired: false, needsUser: true, label: 'Forward' },
  delegate: { title: 'Delegate Request', variant: 'primary', remarksRequired: false, needsUser: true, label: 'Delegate' },
};

/**
 * Collects remarks (and a target user for forward/delegate) and invokes
 * onConfirm({ remarks, to_user_id }). onConfirm may be async.
 */
export default function ActionModal({ open, action, onConfirm, onClose }) {
  const cfg = CONFIG[action] || CONFIG.approve;
  const [remarks, setRemarks] = useState('');
  const [toUserId, setToUserId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { options: users } = useOptions(
    () => (cfg.needsUser ? lookupService.managers() : Promise.resolve([])),
    [cfg.needsUser, open]
  );

  const reset = () => {
    setRemarks('');
    setToUserId('');
    setError('');
  };

  const handleConfirm = async () => {
    if (cfg.remarksRequired && !remarks.trim()) {
      setError('Remarks are required for this action.');
      return;
    }
    if (cfg.needsUser && !toUserId) {
      setError('Please select a user.');
      return;
    }
    setLoading(true);
    try {
      await onConfirm({ remarks: remarks.trim() || undefined, to_user_id: toUserId || undefined });
      reset();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      title={cfg.title}
      onClose={loading ? () => {} : onClose}
      footer={
        <>
          <Button variant="light" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={cfg.variant} onClick={handleConfirm} loading={loading}>
            {cfg.label}
          </Button>
        </>
      }
    >
      {cfg.needsUser && (
        <FormSelect
          label="Send to"
          required
          options={users}
          placeholder="Select user"
          value={toUserId}
          onChange={(e) => setToUserId(e.target.value)}
        />
      )}
      <div className="mb-2">
        <label className="form-label fw-semibold">
          Remarks{cfg.remarksRequired && <span className="text-danger ms-1">*</span>}
        </label>
        <textarea
          className="form-control"
          rows={3}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Add a note..."
        />
      </div>
      {error && <div className="text-danger small">{error}</div>}
    </Modal>
  );
}

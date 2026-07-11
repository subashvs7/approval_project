import { useEffect, useState } from 'react';
import { alertSuccess } from '../../utils/swal';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Spinner from '../ui/Spinner';
import RequestStatusBadge from './RequestStatusBadge';
import RequestTimeline from './RequestTimeline';
import RequestAttachments from './RequestAttachments';
import ActionModal from './ActionModal';
import requestService from '../../services/requestService';
import approvalService from '../../services/approvalService';

/**
 * Detail view for a request. `mode` decides which actions are offered:
 *  - 'requester' : submit / cancel / clone
 *  - 'approver'  : approve / reject / return / forward / delegate
 */
export default function RequestDetailModal({ open, requestId, mode = 'requester', onClose, onChanged }) {
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState(null);

  const fetcher = mode === 'approver' ? approvalService.get : requestService.get;

  useEffect(() => {
    let active = true;
    if (open && requestId) {
      setLoading(true);
      fetcher(requestId)
        .then((data) => active && setRequest(data))
        .catch(() => active && onClose())
        .finally(() => active && setLoading(false));
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, requestId]);

  // Refresh the detail (e.g. after an attachment upload/delete) and the list.
  const reload = async () => {
    const data = await fetcher(requestId);
    setRequest(data);
    onChanged?.();
  };

  const afterChange = async (updated, message) => {
    setRequest(updated);
    onChanged?.();
    if (message) await alertSuccess(message);
  };

  const runRequester = async (fn, message) => {
    setBusy(true);
    try {
      const updated = await fn();
      await afterChange(updated, message);
    } finally {
      setBusy(false);
    }
  };

  const handleApproverAction = async ({ remarks, to_user_id }) => {
    const id = request.id;
    let updated;
    if (action === 'approve') updated = await approvalService.approve(id, remarks);
    else if (action === 'reject') updated = await approvalService.reject(id, remarks);
    else if (action === 'return') updated = await approvalService.returnRequest(id, remarks);
    else if (action === 'forward') updated = await approvalService.forward(id, { to_user_id, remarks });
    else if (action === 'delegate') updated = await approvalService.delegate(id, { to_user_id, remarks });
    await afterChange(updated, `Request ${action === 'return' ? 'returned' : action + 'd'}.`);
  };

  const footer = !request ? null : (
    <div className="d-flex flex-wrap gap-2 w-100 justify-content-end">
      {mode === 'requester' && (
        <>
          {request.can_submit && (
            <Button variant="success" icon="bi-send" loading={busy}
              onClick={() => runRequester(() => requestService.submit(request.id), 'Request submitted for approval.')}>
              Submit
            </Button>
          )}
          {request.can_cancel && (
            <Button variant="outline-danger" loading={busy}
              onClick={() => runRequester(() => requestService.cancel(request.id), 'Request cancelled.')}>
              Cancel Request
            </Button>
          )}
          <Button variant="outline-secondary" icon="bi-files" loading={busy}
            onClick={() => runRequester(async () => { await requestService.clone(request.id); return request; }, 'Request cloned to a new draft.')}>
            Clone
          </Button>
        </>
      )}
      {mode === 'approver' && request.can_act && (
        <>
          <Button variant="success" icon="bi-check-lg" onClick={() => setAction('approve')}>Approve</Button>
          <Button variant="danger" icon="bi-x-lg" onClick={() => setAction('reject')}>Reject</Button>
          <Button variant="info" icon="bi-arrow-return-left" onClick={() => setAction('return')}>Return</Button>
          <Button variant="outline-primary" icon="bi-arrow-right" onClick={() => setAction('forward')}>Forward</Button>
          <Button variant="outline-primary" icon="bi-person-check" onClick={() => setAction('delegate')}>Delegate</Button>
        </>
      )}
      <Button variant="light" onClick={onClose}>Close</Button>
    </div>
  );

  return (
    <>
      <Modal
        open={open}
        size="xl"
        title={request ? `Request ${request.request_number}` : 'Request'}
        onClose={onClose}
        footer={footer}
      >
        {loading || !request ? (
          <Spinner label="Loading request..." />
        ) : (
          <div>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              <RequestStatusBadge status={request.request_status} />
              <span className="badge text-bg-light">{request.approval_type?.name}</span>
              {request.amount && <span className="badge text-bg-light">Amount: {request.amount}</span>}
              <span className="badge text-bg-light text-capitalize">Priority: {request.priority}</span>
              {request.workflow && <span className="badge text-bg-light">Workflow: {request.workflow.name}</span>}
            </div>

            <h5 className="fw-bold">{request.title}</h5>
            {mode === 'approver' && request.requester && (
              <p className="text-muted mb-1 small">
                <i className="bi bi-person me-1" />
                {request.requester.name} ({request.requester.employee_code})
              </p>
            )}
            {request.description && <p className="text-body-secondary">{request.description}</p>}

            <hr />
            <RequestAttachments
              requestId={request.id}
              attachments={request.attachments}
              canUpload={request.can_upload}
              onChanged={reload}
            />

            <hr />
            <RequestTimeline request={request} currentStep={request.current_step} />
          </div>
        )}
      </Modal>

      <ActionModal
        open={Boolean(action)}
        action={action || 'approve'}
        onConfirm={handleApproverAction}
        onClose={() => setAction(null)}
      />
    </>
  );
}

import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { alertSuccess, confirmAction } from '../../utils/swal';
import attachmentService from '../../services/attachmentService';
import { extractValidationErrors } from '../../services/api';
import Button from '../ui/Button';

const ICON_BY_EXT = {
  pdf: 'bi-file-earmark-pdf text-danger',
  doc: 'bi-file-earmark-word text-primary',
  docx: 'bi-file-earmark-word text-primary',
  xls: 'bi-file-earmark-excel text-success',
  xlsx: 'bi-file-earmark-excel text-success',
  csv: 'bi-file-earmark-spreadsheet text-success',
  txt: 'bi-file-earmark-text',
};

function fileIcon(att) {
  if (att.is_image) return 'bi-file-earmark-image text-info';
  const ext = att.file_name.split('.').pop().toLowerCase();
  return ICON_BY_EXT[ext] || 'bi-file-earmark';
}

function humanSize(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

/**
 * Attachment list + uploader for a request detail view.
 */
export default function RequestAttachments({ requestId, attachments = [], canUpload, onChanged }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    try {
      await attachmentService.upload(requestId, files);
      onChanged?.();
      await alertSuccess(`${files.length} file(s) uploaded.`);
    } catch (error) {
      const errs = extractValidationErrors(error);
      const first = Object.values(errs)[0];
      toast.error(first || 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleDownload = async (att) => {
    setDownloadingId(att.id);
    try {
      await attachmentService.download(att.id, att.file_name);
    } catch {
      toast.error('Download failed.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (att) => {
    const confirmed = await confirmAction({
      title: 'Remove attachment?',
      text: `Are you sure you want to remove "${att.file_name}"?`,
      confirmButtonText: 'Yes, remove it',
    });
    if (!confirmed) return;
    try {
      await attachmentService.remove(att.id);
      onChanged?.();
      await alertSuccess('Attachment removed.');
    } catch {
      /* handled by interceptor */
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="fw-bold text-uppercase text-muted small mb-0">
          Attachments {attachments.length > 0 && <span className="text-muted">({attachments.length})</span>}
        </h6>
        {canUpload && (
          <>
            <input
              ref={inputRef}
              type="file"
              multiple
              className="d-none"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png,.gif,.webp"
              onChange={handleUpload}
            />
            <Button
              variant="outline-primary"
              icon="bi-paperclip"
              loading={uploading}
              onClick={() => inputRef.current?.click()}
            >
              Upload
            </Button>
          </>
        )}
      </div>

      {attachments.length === 0 ? (
        <p className="text-muted small mb-0">No attachments.</p>
      ) : (
        <ul className="list-group">
          {attachments.map((att) => (
            <li key={att.id} className="list-group-item d-flex align-items-center">
              <i className={`bi ${fileIcon(att)} fs-5 me-2`} />
              <div className="flex-grow-1">
                <div className="small fw-semibold text-truncate" style={{ maxWidth: 320 }}>
                  {att.file_name}
                </div>
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {humanSize(att.file_size)}
                  {att.uploaded_by ? ` · ${att.uploaded_by.name}` : ''}
                </div>
              </div>
              <button
                className="btn btn-sm btn-light me-1"
                title="Download"
                disabled={downloadingId === att.id}
                onClick={() => handleDownload(att)}
              >
                <i className={`bi ${downloadingId === att.id ? 'bi-hourglass-split' : 'bi-download'}`} />
              </button>
              {canUpload && (
                <button className="btn btn-sm btn-light text-danger" title="Remove" onClick={() => handleDelete(att)}>
                  <i className="bi bi-trash" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

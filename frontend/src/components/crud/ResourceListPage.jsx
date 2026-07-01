import { useState } from 'react';
import { toast } from 'react-toastify';
import useAuth from '../../hooks/useAuth';
import useCrud from '../../hooks/useCrud';
import PageHeader from '../ui/PageHeader';
import SearchInput from '../ui/SearchInput';
import DataTable from '../ui/DataTable';
import Pagination from '../ui/Pagination';
import Modal from '../ui/Modal';
import ConfirmDialog from '../ui/ConfirmDialog';
import Button from '../ui/Button';

/**
 * Generic list + create/edit/delete page for a master resource. Each master
 * supplies columns, a form renderer and permission slugs; everything else
 * (search, sort, pagination, modal, delete confirm, permission gating) is
 * handled here once.
 *
 * Props:
 *  - title, subtitle, entityName
 *  - service: crud service
 *  - crudOptions: { perPage, initialSort, initialFilters }
 *  - columns: DataTable columns
 *  - searchPlaceholder
 *  - permissions: { create, edit, delete }
 *  - createLabel
 *  - modalSize
 *  - renderForm: ({ record, onSubmit, onCancel }) => ReactNode
 *  - renderFilters: ({ filters, setFilters }) => ReactNode (optional)
 */
export default function ResourceListPage({
  title,
  subtitle,
  entityName = 'Record',
  service,
  crudOptions,
  columns,
  searchPlaceholder = 'Search...',
  permissions = {},
  createLabel = 'New',
  modalSize = 'lg',
  renderForm,
  renderFilters,
  canDeleteRow,
  canEditRow,
  isEmbedded = false,
}) {
  const { hasPermission } = useAuth();
  const crud = useCrud(service, crudOptions);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const canCreate = !permissions.create || hasPermission(permissions.create);
  const canEdit = !permissions.edit || hasPermission(permissions.edit);
  const canDelete = !permissions.delete || hasPermission(permissions.delete);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  // Returns a promise; throws on validation error so the form can surface it.
  const submitRecord = async (payload) => {
    if (editing) {
      await crud.update(editing.id, payload);
    } else {
      await crud.create(payload);
    }
    toast.success(`${entityName} ${editing ? 'updated' : 'created'} successfully.`);
    closeModal();
  };

  const confirmDelete = async () => {
    await crud.remove(deleting.id);
    toast.success(`${entityName} deleted successfully.`);
    setDeleting(null);
  };

  const actions =
    canEdit || canDelete
      ? (row) => {
          const showEdit = canEdit && (!canEditRow || canEditRow(row));
          const showDelete = canDelete && (!canDeleteRow || canDeleteRow(row));
          return (
            <>
              {showEdit && (
                <button className="btn btn-sm btn-light me-1" title="Edit" onClick={() => openEdit(row)}>
                  <i className="bi bi-pencil" />
                </button>
              )}
              {showDelete && (
                <button className="btn btn-sm btn-light text-danger" title="Delete" onClick={() => setDeleting(row)}>
                  <i className="bi bi-trash" />
                </button>
              )}
            </>
          );
        }
      : null;

  return (
    <div>
      {!isEmbedded && (
        <PageHeader title={title} subtitle={subtitle}>
          {canCreate && (
            <Button icon="bi-plus-lg" onClick={openCreate}>
              {createLabel}
            </Button>
          )}
        </PageHeader>
      )}

      <div className={`card border-0 ${isEmbedded ? '' : 'shadow-sm'}`}>
        <div className="card-body border-bottom d-flex flex-wrap gap-2 align-items-center justify-content-between">
          <div className="d-flex flex-wrap gap-2 align-items-center flex-grow-1">
            <SearchInput onSearch={crud.setSearch} placeholder={searchPlaceholder} />
            {renderFilters && renderFilters({ filters: crud.filters, setFilters: crud.setFilters })}
          </div>
          {isEmbedded && canCreate && (
            <Button icon="bi-plus-lg" onClick={openCreate}>
              {createLabel}
            </Button>
          )}
        </div>

        <DataTable
          columns={columns}
          rows={crud.rows}
          loading={crud.loading}
          sort={crud.sort}
          onSort={crud.toggleSort}
          actions={actions}
          emptyText={`No ${entityName.toLowerCase()}s found.`}
        />

        <Pagination meta={crud.pagination} onPageChange={crud.setPage} />
      </div>

      <Modal
        open={modalOpen}
        title={`${editing ? 'Edit' : 'New'} ${entityName}`}
        onClose={closeModal}
        size={modalSize}
      >
        {modalOpen &&
          renderForm({ record: editing, onSubmit: submitRecord, onCancel: closeModal })}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${entityName}`}
        message={`Are you sure you want to delete "${deleting?.name}"? This can be reactivated later by an administrator.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

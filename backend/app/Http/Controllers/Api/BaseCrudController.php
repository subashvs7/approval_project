<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Reusable CRUD controller for "master" resources.
 *
 * Concrete controllers only declare configuration (model, resource, request
 * classes and the searchable/sortable/filterable/relation lists). All the
 * heavy lifting — global search, column filters, date filters, sorting,
 * pagination, logical delete and dropdown options — lives here so it is
 * implemented once and never duplicated.
 *
 * FormRequest classes are resolved from the container, which validates them
 * against the current request automatically.
 */
abstract class BaseCrudController extends Controller
{
    /** @var class-string<Model> */
    abstract protected function modelClass(): string;

    /** @var class-string */
    abstract protected function resourceClass(): string;

    /** @var class-string */
    abstract protected function storeRequestClass(): string;

    /** @var class-string */
    abstract protected function updateRequestClass(): string;

    /** Columns included in the global "search" term (LIKE). */
    protected array $searchable = [];

    /** Columns the client may sort by. */
    protected array $sortable = ['id', 'status', 'created_at'];

    protected string $defaultSort = 'id';

    protected string $defaultSortDir = 'desc';

    /** Relations eager-loaded for index/show. */
    protected array $relations = [];

    /** Relations counted (withCount) for index. */
    protected array $withCount = [];

    /** Exact-match query filters the client may pass (e.g. company_id, status). */
    protected array $filterable = [];

    /** Column used as the label for dropdown options. */
    protected string $optionLabel = 'name';

    /** Columns by which the options() endpoint may be filtered. */
    protected array $optionFilterable = [];

    /** Human label used in response messages. */
    protected string $label = 'Record';

    /**
     * GET /resource — paginated, searchable, sortable, filterable list.
     */
    public function index(Request $request): JsonResponse
    {
        $model = $this->modelClass();
        $query = $model::query()->with($this->relations);

        if (! empty($this->withCount)) {
            $query->withCount($this->withCount);
        }

        $this->applySearch($query, $request);
        $this->applyFilters($query, $request);
        $this->applyDateRange($query, $request);
        $this->applySorting($query, $request);

        $perPage = (int) $request->input('per_page', 15);
        $perPage = max(1, min($perPage, 100));

        $paginator = $query->paginate($perPage)->withQueryString();
        $resource = $this->resourceClass();

        return $this->paginatedResponse(
            $resource::collection($paginator),
            $this->label . 's fetched successfully.'
        );
    }

    /**
     * POST /resource
     */
    public function store(): JsonResponse
    {
        $data = app($this->storeRequestClass())->validated();
        $data = $this->beforeSave($data, null);

        $record = $this->modelClass()::create($data);
        $this->afterSave($record, true);
        $record->load($this->relations);

        $resource = $this->resourceClass();

        return $this->createdResponse(new $resource($record), $this->label . ' created successfully.');
    }

    /**
     * GET /resource/{id}
     */
    public function show(int $id): JsonResponse
    {
        $record = $this->modelClass()::with($this->relations)->findOrFail($id);
        $resource = $this->resourceClass();

        return $this->successResponse(new $resource($record), $this->label . ' fetched successfully.');
    }

    /**
     * PUT /resource/{id}
     */
    public function update(int $id): JsonResponse
    {
        $record = $this->modelClass()::findOrFail($id);

        $data = app($this->updateRequestClass())->validated();
        $data = $this->beforeSave($data, $record);

        $record->update($data);
        $this->afterSave($record, false);
        $record->load($this->relations);

        $resource = $this->resourceClass();

        return $this->successResponse(new $resource($record), $this->label . ' updated successfully.');
    }

    /**
     * DELETE /resource/{id} — logical delete (status=0, is_deleted=1).
     */
    public function destroy(int $id): JsonResponse
    {
        $record = $this->modelClass()::findOrFail($id);
        $record->markAsDeleted();

        return $this->noContentResponse($this->label . ' deleted successfully.');
    }

    /**
     * GET /resource/options — active records for dropdowns ({id,label}).
     */
    public function options(Request $request): JsonResponse
    {
        $model = $this->modelClass();
        $query = $model::active()->orderBy($this->optionLabel);

        foreach ($this->optionFilterable as $col) {
            if ($request->filled($col)) {
                $query->where($col, $request->input($col));
            }
        }

        $rows = $query->get();
        $options = $rows->map(fn ($r) => [
            'id' => $r->id,
            'label' => $r->{$this->optionLabel},
        ])->values();

        return $this->successResponse($options, 'Options fetched successfully.');
    }

    /* ------------------------------------------------------------------ */
    /*  Query helpers                                                      */
    /* ------------------------------------------------------------------ */

    protected function applySearch(Builder $query, Request $request): void
    {
        $term = trim((string) $request->input('search', ''));
        if ($term === '' || empty($this->searchable)) {
            return;
        }

        $query->where(function (Builder $q) use ($term): void {
            foreach ($this->searchable as $i => $column) {
                $method = $i === 0 ? 'where' : 'orWhere';
                $q->{$method}($column, 'like', "%{$term}%");
            }
        });
    }

    protected function applyFilters(Builder $query, Request $request): void
    {
        foreach ($this->filterable as $column) {
            if ($request->filled($column)) {
                $query->where($column, $request->input($column));
            }
        }
    }

    protected function applyDateRange(Builder $query, Request $request): void
    {
        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->input('date_from'));
        }
        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->input('date_to'));
        }
    }

    protected function applySorting(Builder $query, Request $request): void
    {
        $sortBy = $request->input('sort_by', $this->defaultSort);
        if (! in_array($sortBy, $this->sortable, true)) {
            $sortBy = $this->defaultSort;
        }

        $dir = strtolower((string) $request->input('sort_dir', $this->defaultSortDir));
        $dir = $dir === 'asc' ? 'asc' : 'desc';

        $query->orderBy($sortBy, $dir);
    }

    /* ------------------------------------------------------------------ */
    /*  Hooks (override in concrete controllers when needed)               */
    /* ------------------------------------------------------------------ */

    /**
     * Transform validated data before create/update.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        return $data;
    }

    /**
     * Run side effects after a record is saved.
     */
    protected function afterSave(Model $record, bool $isCreating): void
    {
        //
    }
}

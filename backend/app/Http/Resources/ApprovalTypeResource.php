<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ApprovalTypeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'approval_category_id' => $this->approval_category_id,
            'category' => $this->whenLoaded('category', fn () => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null),
            'name' => $this->name,
            'code' => $this->code,
            'description' => $this->description,
            'requires_amount' => (bool) $this->requires_amount,
            'icon' => $this->icon,
            'status' => $this->status,
            'workflows_count' => $this->whenCounted('workflows'),
            'created_at' => optional($this->created_at)->toIso8601String(),
        ];
    }
}

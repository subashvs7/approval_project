<?php

namespace App\Services;

use App\Models\LoginHistory;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthService
{
    /**
     * Authenticate a user and issue a Sanctum token.
     *
     * @return array{user: User, token: string}
     *
     * @throws ValidationException
     */
    public function login(array $data, Request $request): array
    {
        // active() + global NotDeletedScope => only active, non-deleted users.
        $user = User::active()->where('email', $data['email'])->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            $this->recordHistory(null, $data['email'], 'failed', $request);

            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        $user->load('role.permissions');

        $deviceName = $data['device_name'] ?? ($request->userAgent() ?? 'spa');
        $token = $user->createToken($deviceName)->plainTextToken;

        $this->recordHistory($user->id, $user->email, 'login', $request);

        return ['user' => $user, 'token' => $token];
    }

    /**
     * Revoke the token used for the current request.
     */
    public function logout(User $user, Request $request): void
    {
        $token = $user->currentAccessToken();
        if ($token) {
            $token->delete();
        }

        $this->recordHistory($user->id, $user->email, 'logout', $request);
    }

    /**
     * Change the authenticated user's password and revoke other tokens.
     *
     * @throws ValidationException when the current password is incorrect.
     */
    public function changePassword(User $user, string $currentPassword, string $newPassword): void
    {
        if (! Hash::check($currentPassword, $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The current password is incorrect.'],
            ]);
        }

        $user->forceFill(['password' => Hash::make($newPassword)])->save();

        // Invalidate all other sessions/tokens, keep the current one.
        $currentId = optional($user->currentAccessToken())->id;
        $user->tokens()->where('id', '!=', $currentId)->delete();
    }

    /**
     * Send a password reset link. Returns the broker status string.
     */
    public function sendResetLink(string $email): string
    {
        return Password::sendResetLink(['email' => $email]);
    }

    /**
     * Reset the password from a token. Returns the broker status string.
     */
    public function resetPassword(array $data): string
    {
        return Password::reset($data, function (User $user, string $password) {
            $user->forceFill([
                'password' => Hash::make($password),
                'remember_token' => Str::random(60),
            ])->save();

            // Revoke all tokens after a reset.
            $user->tokens()->delete();
        });
    }

    protected function recordHistory(?int $userId, ?string $email, string $event, Request $request): void
    {
        LoginHistory::create([
            'user_id' => $userId,
            'email' => $email,
            'event' => $event,
            'ip_address' => $request->ip(),
            'user_agent' => Str::limit((string) $request->userAgent(), 1000, ''),
            'logged_in_at' => $event === 'login' ? Carbon::now() : null,
            'logged_out_at' => $event === 'logout' ? Carbon::now() : null,
        ]);
    }
}

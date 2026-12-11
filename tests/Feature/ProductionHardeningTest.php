<?php

namespace Tests\Feature;

use App\Providers\AppServiceProvider;
use Tests\TestCase;

class ProductionHardeningTest extends TestCase
{
    public function test_production_responses_carry_hsts(): void
    {
        $this->app['env'] = 'production';

        $this->get('/login')
            ->assertOk()
            ->assertHeader('Strict-Transport-Security', 'max-age=31536000');
    }

    public function test_local_responses_do_not_carry_hsts(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertHeaderMissing('Strict-Transport-Security');
    }

    public function test_production_generates_https_urls(): void
    {
        $this->assertStringStartsWith('http://', url('/login'));

        $this->app['env'] = 'production';
        (new AppServiceProvider($this->app))->boot();

        $this->assertStringStartsWith('https://', url('/login'));
    }

    public function test_session_cookies_are_secure_by_default_in_production(): void
    {
        $this->assertFalse($this->sessionConfigFor('local')['secure']);
        $this->assertTrue($this->sessionConfigFor('production')['secure']);
    }

    /**
     * @return array<string, mixed>
     */
    private function sessionConfigFor(string $environment): array
    {
        $previous = $_SERVER['APP_ENV'] ?? null;
        $_SERVER['APP_ENV'] = $environment;

        try {
            return require config_path('session.php');
        } finally {
            $_SERVER['APP_ENV'] = $previous;
        }
    }
}

<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseDriverTest extends TestCase
{
    public function test_database_connection_uses_the_expected_driver(): void
    {
        $driver = DB::connection()->getPdo()->getAttribute(\PDO::ATTR_DRIVER_NAME);

        $this->assertSame(config('database.default'), $driver);

        if ($expected = getenv('CI_EXPECTED_DB_DRIVER')) {
            $this->assertSame($expected, $driver);
        }
    }
}

# Database table catalogue (generated)

Generated from the live schema by `db/tools/catalogue.py` after `db/migrations/*.sql`. Do not edit by hand.

Tables: **115** in `public` (+ `app.code_sequences`, `app.issued_codes`). RLS column: ✓ = enabled (number of policies).

## 0001_foundation.sql

## 0002_identity_catalog.sql

### `cities`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `name_ar` | text |  |  |
| `name_en` | text | yes |  |
| `region_ar` | text |  |  |
| `lat` | double precision | yes |  |
| `lng` | double precision | yes |  |
| `active` | boolean |  | `true` |
| `created_at` | timestamp with time zone |  | `now()` |

### `platform_settings`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `key` | text |  |  |
| `value` | text |  |  |
| `updated_at` | timestamp with time zone |  | `now()` |

### `plans`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `key` | text |  |  |
| `name_ar` | text |  |  |
| `list_price_minor` | bigint | yes |  |
| `per_order_fee_minor` | bigint | yes |  |
| `billing_period` | text |  | `'monthly'::text` |
| `active` | boolean |  | `true` |
| `created_at` | timestamp with time zone |  | `now()` |

### `tenants`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  |  |
| `type` | tenant_type |  |  |
| `name` | text |  |  |
| `legal_name` | text | yes |  |
| `cr_number` | text | yes |  |
| `cr_verified_at` | timestamp with time zone | yes |  |
| `vat_number` | text | yes |  |
| `national_address` | text | yes |  |
| `national_address_code` | text | yes |  |
| `city_id` | uuid | yes | → `cities` |
| `status` | tenant_status |  | `'pending'::tenant_status` |
| `fee_model` | fee_model | yes |  |
| `plan_id` | uuid | yes | → `plans` |
| `iban_enc` | bytea | yes |  |
| `iban_last4` | text | yes |  |
| `logo_file_id` | uuid | yes | → `files` |
| `settings` | jsonb |  | `'{}'::jsonb` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `branches`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `name` | text |  |  |
| `city_id` | uuid | yes | → `cities` |
| `created_at` | timestamp with time zone |  | `now()` |

### `users`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('US'::text)` |
| `phone` | text |  |  |
| `phone_verified_at` | timestamp with time zone | yes |  |
| `email` | citext | yes |  |
| `email_verified_at` | timestamp with time zone | yes |  |
| `name` | text |  |  |
| `password_hash` | text | yes |  |
| `national_id_enc` | bytea | yes |  |
| `national_id_last4` | text | yes |  |
| `nafath_verified_at` | timestamp with time zone | yes |  |
| `locale` | text |  | `'ar'::text` |
| `status` | user_status |  | `'active'::user_status` |
| `is_platform_staff` | boolean |  | `false` |
| `mfa_required` | boolean |  | `false` |
| `failed_otp_count` | smallint |  | `0` |
| `locked_until` | timestamp with time zone | yes |  |
| `last_login_at` | timestamp with time zone | yes |  |
| `avatar_file_id` | uuid | yes | → `files` |
| `deleted_at` | timestamp with time zone | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `permissions`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `key` | text |  |  |
| `name_ar` | text |  |  |
| `scope` | role_scope |  | `'tenant'::role_scope` |

### `roles`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `scope` | role_scope |  |  |
| `tenant_id` | uuid | yes | → `tenants` |
| `key` | text |  |  |
| `name_ar` | text |  |  |
| `is_system` | boolean |  | `false` |
| `mfa_required` | boolean |  | `false` |
| `created_at` | timestamp with time zone |  | `now()` |

### `role_permissions`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `role_id` | uuid |  | → `roles` |
| `permission_key` | text |  | → `permissions` |

### `memberships`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `user_id` | uuid |  | → `users` |
| `role_id` | uuid |  | → `roles` |
| `branch_id` | uuid | yes | → `branches` |
| `title` | text | yes |  |
| `status` | text |  | `'active'::text` |
| `invited_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `platform_staff`  ·  RLS ✓ (0)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `user_id` | uuid |  | → `users` |
| `role_id` | uuid |  | → `roles` |
| `created_at` | timestamp with time zone |  | `now()` |

### `devices`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `user_id` | uuid |  | → `users` |
| `platform` | text |  |  |
| `name` | text | yes |  |
| `push_token` | text | yes |  |
| `trusted` | boolean |  | `false` |
| `last_seen_at` | timestamp with time zone | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `sessions`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `user_id` | uuid |  | → `users` |
| `device_id` | uuid | yes | → `devices` |
| `active_tenant_id` | uuid | yes | → `tenants` |
| `refresh_token_hash` | text |  |  |
| `ip` | inet | yes |  |
| `user_agent` | text | yes |  |
| `city_guess` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `last_seen_at` | timestamp with time zone |  | `now()` |
| `expires_at` | timestamp with time zone |  |  |
| `revoked_at` | timestamp with time zone | yes |  |
| `impersonation_session_id` | uuid | yes | → `impersonation_sessions` |

### `otp_challenges`  ·  RLS —
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `phone` | text |  |  |
| `purpose` | otp_purpose |  |  |
| `user_id` | uuid | yes | → `users` |
| `ref_type` | text | yes |  |
| `ref_id` | uuid | yes |  |
| `gateway_ref` | text | yes |  |
| `code_hash` | text | yes |  |
| `attempts` | smallint |  | `0` |
| `max_attempts` | smallint |  | `5` |
| `expires_at` | timestamp with time zone |  |  |
| `verified_at` | timestamp with time zone | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `password_resets`  ·  RLS —
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `user_id` | uuid |  | → `users` |
| `token_hash` | text |  |  |
| `expires_at` | timestamp with time zone |  |  |
| `used_at` | timestamp with time zone | yes |  |
| `requested_ip` | inet | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `api_keys`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `name` | text |  |  |
| `prefix` | text |  |  |
| `key_hash` | text |  |  |
| `last4` | text |  |  |
| `scopes` | text[] |  | `'{}'::text[]` |
| `expires_at` | timestamp with time zone | yes |  |
| `grace_until` | timestamp with time zone | yes |  |
| `rotated_from` | uuid | yes | → `api_keys` |
| `revoked_at` | timestamp with time zone | yes |  |
| `last_used_at` | timestamp with time zone | yes |  |
| `created_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `files`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid | yes | → `tenants` |
| `owner_user_id` | uuid | yes | → `users` |
| `bucket` | text |  |  |
| `object_key` | text |  |  |
| `kind` | text |  |  |
| `content_type` | text |  |  |
| `size_bytes` | bigint | yes |  |
| `sha256` | text | yes |  |
| `width` | integer | yes |  |
| `height` | integer | yes |  |
| `status` | file_status |  | `'pending'::file_status` |
| `variants` | jsonb |  | `'{}'::jsonb` |
| `taken_at` | timestamp with time zone | yes |  |
| `lat` | double precision | yes |  |
| `lng` | double precision | yes |  |
| `created_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |
| `deleted_at` | timestamp with time zone | yes |  |

### `brands`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `name_ar` | text |  |  |
| `name_en` | text |  |  |
| `active` | boolean |  | `true` |

### `models`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `brand_id` | uuid |  | → `brands` |
| `name_ar` | text |  |  |
| `name_en` | text |  |  |
| `active` | boolean |  | `true` |

### `trims`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `model_id` | uuid |  | → `models` |
| `name` | text |  |  |
| `year_from` | smallint |  |  |
| `year_to` | smallint | yes |  |
| `body_type` | body_type |  |  |
| `fuel` | fuel_type |  |  |
| `transmission` | transmission_type |  |  |
| `active` | boolean |  | `true` |

### `locations`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `type` | location_type |  |  |
| `name` | text |  |  |
| `owner_tenant_id` | uuid | yes | → `tenants` |
| `city_id` | uuid |  | → `cities` |
| `district` | text | yes |  |
| `address` | text | yes |  |
| `national_address_code` | text | yes |  |
| `lat` | double precision |  |  |
| `lng` | double precision |  |  |
| `osm_ref` | text | yes |  |
| `hours` | jsonb |  | `'{}'::jsonb` |
| `capacity` | integer | yes |  |
| `visible_in_order_form` | boolean |  | `true` |
| `status` | text |  | `'active'::text` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `features`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `key` | text |  |  |
| `name_ar` | text |  |  |
| `module` | text |  |  |
| `type` | feature_type |  |  |
| `unit_ar` | text | yes |  |

### `plan_features`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `plan_id` | uuid |  | → `plans` |
| `feature_key` | text |  | → `features` |
| `enabled` | boolean |  | `true` |
| `limit_value` | bigint | yes |  |

### `addons`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `key` | text |  |  |
| `name_ar` | text |  |  |
| `price_minor` | bigint |  |  |
| `period` | text |  |  |
| `plans` | text[] |  | `'{}'::text[]` |
| `active` | boolean |  | `true` |

### `addon_features`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `addon_id` | uuid |  | → `addons` |
| `feature_key` | text |  | → `features` |
| `grant_bool` | boolean | yes |  |
| `increment` | bigint | yes |  |

### `tenant_addons`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `addon_id` | uuid |  | → `addons` |
| `starts_at` | timestamp with time zone |  | `now()` |
| `ends_at` | timestamp with time zone | yes |  |
| `activated_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `tenant_overrides`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `feature_key` | text |  | → `features` |
| `enabled` | boolean | yes |  |
| `limit_value` | bigint | yes |  |
| `price_minor` | bigint | yes |  |
| `reason` | text |  |  |
| `expires_at` | timestamp with time zone | yes |  |
| `created_by` | uuid |  | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `module_activations`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `tenant_id` | uuid |  | → `tenants` |
| `module` | module_key |  |  |
| `state` | module_state |  | `'off'::module_state` |
| `changed_by` | uuid | yes | → `users` |
| `changed_at` | timestamp with time zone |  | `now()` |

### `module_activation_requests`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `module` | module_key |  |  |
| `items` | jsonb |  | `'{}'::jsonb` |
| `status` | text |  | `'draft'::text` |
| `submitted_at` | timestamp with time zone | yes |  |
| `reviewed_by` | uuid | yes | → `users` |
| `reviewed_at` | timestamp with time zone | yes |  |
| `review_note` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `usage_counters`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `tenant_id` | uuid |  | → `tenants` |
| `feature_key` | text |  | → `features` |
| `period` | text |  | `'lifetime'::text` |
| `used` | bigint |  | `0` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `provider_applications`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `modules` | module_key[] |  |  |
| `fee_model` | fee_model |  |  |
| `status` | text |  | `'draft'::text` |
| `submitted_at` | timestamp with time zone | yes |  |
| `decided_by` | uuid | yes | → `users` |
| `decided_at` | timestamp with time zone | yes |  |
| `decision_note` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `application_documents`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `application_id` | uuid |  | → `provider_applications` |
| `type` | text |  |  |
| `file_id` | uuid | yes | → `files` |
| `auto_check` | text |  | `'none'::text` |
| `status` | text |  | `'uploaded'::text` |
| `reviewer_note` | text | yes |  |
| `expires_on` | date | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `legal_documents`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `kind` | text |  |  |
| `version` | text |  |  |
| `effective_from` | date |  |  |
| `body_md` | text |  |  |
| `published_at` | timestamp with time zone | yes |  |

### `legal_acceptances`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `document_id` | uuid |  | → `legal_documents` |
| `user_id` | uuid | yes | → `users` |
| `tenant_id` | uuid | yes | → `tenants` |
| `signed_by` | uuid | yes | → `users` |
| `nafath_ref` | text | yes |  |
| `ip` | inet | yes |  |
| `accepted_at` | timestamp with time zone |  | `now()` |

## 0003_vehicles_orders.sql

### `provider_customers`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `ref` | text |  |  |
| `kind` | text |  |  |
| `linked_tenant_id` | uuid | yes | → `tenants` |
| `linked_user_id` | uuid | yes | → `users` |
| `name` | text |  |  |
| `cr_number` | text | yes |  |
| `cr_verified_at` | timestamp with time zone | yes |  |
| `vat_number` | text | yes |  |
| `national_id_enc` | bytea | yes |  |
| `national_id_last4` | text | yes |  |
| `contact_name` | text | yes |  |
| `phone` | text | yes |  |
| `phone_verified_at` | timestamp with time zone | yes |  |
| `email` | citext | yes |  |
| `invite_status` | text |  | `'none'::text` |
| `invited_at` | timestamp with time zone | yes |  |
| `notes` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `vehicles`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('VH'::text)` |
| `owner_tenant_id` | uuid | yes | → `tenants` |
| `owner_user_id` | uuid | yes | → `users` |
| `owner_customer_id` | uuid | yes | → `provider_customers` |
| `trim_id` | uuid | yes | → `trims` |
| `make_text` | text | yes |  |
| `year` | smallint |  |  |
| `color` | text | yes |  |
| `vin` | text | yes |  |
| `plate_letters` | text | yes |  |
| `plate_digits` | text | yes |  |
| `plate_type` | plate_type |  | `'private'::plate_type` |
| `odometer_km` | integer | yes |  |
| `registration_expires_on` | date | yes |  |
| `insurance_expires_on` | date | yes |  |
| `cost_centre_id` | uuid | yes | → `cost_centres` |
| `status` | text |  | `'with_owner'::text` |
| `estimated_value_minor` | bigint | yes |  |
| `cover_file_id` | uuid | yes | → `files` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `vehicle_events`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | bigint |  |  |
| `vehicle_id` | uuid |  | → `vehicles` |
| `type` | text |  |  |
| `ref_type` | text | yes |  |
| `ref_id` | uuid | yes |  |
| `ref_code` | text | yes |  |
| `actor_user_id` | uuid | yes | → `users` |
| `actor_label` | text | yes |  |
| `at` | timestamp with time zone |  | `now()` |
| `data` | jsonb |  | `'{}'::jsonb` |

### `platform_fees`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `service` | service_kind |  |  |
| `kind` | text |  |  |
| `fixed_minor` | bigint | yes |  |
| `percent_bp` | integer | yes |  |
| `charged_to` | text |  | `'provider'::text` |
| `effective_from` | timestamp with time zone |  |  |
| `created_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `transport_rates`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `from_city_id` | uuid |  | → `cities` |
| `to_city_id` | uuid |  | → `cities` |
| `price_sedan_minor` | bigint |  |  |
| `price_suv_minor` | bigint |  |  |
| `price_assessment_roundtrip_minor` | bigint | yes |  |
| `vat_inclusive` | boolean |  | `false` |
| `active` | boolean |  | `true` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `storage_rates`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `location_id` | uuid | yes | → `locations` |
| `body_type` | body_type |  |  |
| `price_day_minor` | bigint |  |  |
| `price_month_minor` | bigint |  |  |
| `vat_inclusive` | boolean |  | `false` |

### `storage_packages`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `name` | text |  |  |
| `features` | text[] |  | `'{}'::text[]` |
| `price_day_minor` | bigint | yes |  |
| `price_month_minor` | bigint |  |  |
| `active` | boolean |  | `true` |
| `created_at` | timestamp with time zone |  | `now()` |

### `cost_centres`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `branch_id` | uuid | yes | → `branches` |
| `name` | text |  |  |
| `budget_minor` | bigint | yes |  |
| `period` | text |  | `'monthly'::text` |
| `created_at` | timestamp with time zone |  | `now()` |

### `approval_rules`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `subject` | text |  |  |
| `service` | service_kind | yes |  |
| `min_amount_minor` | bigint |  | `0` |
| `steps` | jsonb |  |  |
| `active` | boolean |  | `true` |
| `created_at` | timestamp with time zone |  | `now()` |

### `approval_requests`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `rule_id` | uuid | yes | → `approval_rules` |
| `subject` | text |  |  |
| `subject_id` | uuid |  |  |
| `subject_code` | text | yes |  |
| `amount_minor` | bigint | yes |  |
| `status` | approval_status |  | `'pending'::approval_status` |
| `requested_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |
| `decided_at` | timestamp with time zone | yes |  |

### `approval_steps`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `request_id` | uuid |  | → `approval_requests` |
| `seq` | smallint |  |  |
| `role_key` | text |  |  |
| `approver_id` | uuid | yes | → `users` |
| `decision` | approval_status |  | `'pending'::approval_status` |
| `note` | text | yes |  |
| `decided_at` | timestamp with time zone | yes |  |

### `bulk_batches`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `title` | text | yes |  |
| `source_file_id` | uuid | yes | → `files` |
| `service` | service_kind |  |  |
| `rows_total` | integer |  | `0` |
| `rows_valid` | integer |  | `0` |
| `status` | text |  | `'validating'::text` |
| `created_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `bulk_rows`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `batch_id` | uuid |  | → `bulk_batches` |
| `row_no` | integer |  |  |
| `data` | jsonb |  |  |
| `errors` | text[] |  | `'{}'::text[]` |
| `order_id` | uuid | yes | → `orders` |

### `orders`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  |  |
| `service` | service_kind |  |  |
| `source` | order_source |  | `'web'::order_source` |
| `customer_kind` | customer_kind |  |  |
| `client_tenant_id` | uuid | yes | → `tenants` |
| `customer_user_id` | uuid | yes | → `users` |
| `provider_customer_id` | uuid | yes | → `provider_customers` |
| `provider_tenant_id` | uuid |  | → `tenants` |
| `vehicle_id` | uuid |  | → `vehicles` |
| `created_by_provider` | boolean |  | `false` |
| `customer_confirmation` | customer_confirmation |  | `'not_required'::customer_confirmation` |
| `approval_status` | approval_status |  | `'not_required'::approval_status` |
| `cost_centre_id` | uuid | yes | → `cost_centres` |
| `bulk_batch_id` | uuid | yes | → `bulk_batches` |
| `status` | order_status |  | `'draft'::order_status` |
| `payment_mode` | payment_mode |  | `'escrow'::payment_mode` |
| `currency` | character |  | `'SAR'::bpchar` |
| `price_minor` | bigint |  | `0` |
| `addons_minor` | bigint |  | `0` |
| `discount_minor` | bigint |  | `0` |
| `vat_minor` | bigint |  | `0` |
| `total_minor` | bigint |  | `0` |
| `platform_fee_minor` | bigint |  | `0` |
| `platform_fee_vat_minor` | bigint |  | `0` |
| `price_override_reason` | text | yes |  |
| `customer_name_snapshot` | text | yes |  |
| `customer_phone_masked` | text | yes |  |
| `cancel_reason` | text | yes |  |
| `cancel_fee_minor` | bigint | yes |  |
| `cancelled_at` | timestamp with time zone | yes |  |
| `scheduled_at` | timestamp with time zone | yes |  |
| `completed_at` | timestamp with time zone | yes |  |
| `created_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `order_status_history`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | bigint |  |  |
| `order_id` | uuid |  | → `orders` |
| `from_status` | order_status | yes |  |
| `to_status` | order_status |  |  |
| `actor_user_id` | uuid | yes | → `users` |
| `note` | text | yes |  |
| `at` | timestamp with time zone |  | `now()` |

### `order_offers`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid |  | → `orders` |
| `provider_tenant_id` | uuid |  | → `tenants` |
| `price_minor` | bigint |  |  |
| `eta_minutes` | integer | yes |  |
| `status` | text |  | `'offered'::text` |
| `expires_at` | timestamp with time zone |  |  |
| `responded_at` | timestamp with time zone | yes |  |
| `responded_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `quotes`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `requested_by` | uuid | yes | → `users` |
| `client_tenant_id` | uuid | yes | → `tenants` |
| `provider_tenant_id` | uuid |  | → `tenants` |
| `service` | service_kind |  |  |
| `input` | jsonb |  |  |
| `price_minor` | bigint |  |  |
| `vat_minor` | bigint |  |  |
| `eta_minutes` | integer | yes |  |
| `distance_m` | integer | yes |  |
| `valid_until` | timestamp with time zone |  |  |
| `order_id` | uuid | yes | → `orders` |
| `created_at` | timestamp with time zone |  | `now()` |

### `trucks`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `plate_letters` | text |  |  |
| `plate_digits` | text |  |  |
| `kind` | text |  |  |
| `capacity` | smallint |  | `1` |
| `suits` | body_type[] |  | `'{}'::body_type[]` |
| `branch_id` | uuid | yes | → `branches` |
| `status` | text |  | `'available'::text` |
| `created_at` | timestamp with time zone |  | `now()` |

### `driver_profiles`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `user_id` | uuid |  | → `users` |
| `tenant_id` | uuid |  | → `tenants` |
| `licence_number_enc` | bytea | yes |  |
| `licence_expires_on` | date | yes |  |
| `licence_file_id` | uuid | yes | → `files` |
| `id_file_id` | uuid | yes | → `files` |
| `selfie_file_id` | uuid | yes | → `files` |
| `truck_id` | uuid | yes | → `trucks` |
| `branch_id` | uuid | yes | → `branches` |
| `status` | text |  | `'pending_review'::text` |
| `online` | boolean |  | `false` |
| `approved_by` | uuid | yes | → `users` |
| `approved_at` | timestamp with time zone | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `driver_invites`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `name` | text |  |  |
| `phone` | text |  |  |
| `national_id_last4` | text | yes |  |
| `truck_id` | uuid | yes | → `trucks` |
| `branch_id` | uuid | yes | → `branches` |
| `token_hash` | text |  |  |
| `expires_at` | timestamp with time zone |  |  |
| `status` | text |  | `'sent'::text` |
| `user_id` | uuid | yes | → `users` |
| `invited_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `transport_orders`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `order_id` | uuid |  | → `orders` |
| `vehicle_condition` | text |  | `'runs'::text` |
| `truck_kind` | text | yes |  |
| `window_start` | timestamp with time zone | yes |  |
| `window_end` | timestamp with time zone | yes |  |
| `is_assessment_trip` | boolean |  | `false` |
| `insurance_addon` | boolean |  | `false` |
| `notes` | text | yes |  |

### `transport_stops`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid |  | → `orders` |
| `seq` | smallint |  |  |
| `role` | text |  |  |
| `kind` | text |  |  |
| `location_id` | uuid | yes | → `locations` |
| `address` | text | yes |  |
| `lat` | double precision |  |  |
| `lng` | double precision |  |  |
| `contact_name` | text | yes |  |
| `contact_phone` | text | yes |  |
| `otp_required` | boolean |  | `false` |
| `arrived_at` | timestamp with time zone | yes |  |
| `departed_at` | timestamp with time zone | yes |  |

### `transport_assignments`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid |  | → `orders` |
| `driver_user_id` | uuid |  | → `users` |
| `truck_id` | uuid | yes | → `trucks` |
| `assigned_by` | uuid | yes | → `users` |
| `assigned_at` | timestamp with time zone |  | `now()` |
| `released_at` | timestamp with time zone | yes |  |

### `tracking_points`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | bigint |  |  |
| `order_id` | uuid |  | → `orders` |
| `driver_user_id` | uuid |  | → `users` |
| `lat` | double precision |  |  |
| `lng` | double precision |  |  |
| `speed_kmh` | real | yes |  |
| `heading` | real | yes |  |
| `at` | timestamp with time zone |  | `now()` |

### `photos`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `vehicle_id` | uuid |  | → `vehicles` |
| `order_id` | uuid | yes | → `orders` |
| `stop_id` | uuid | yes | → `transport_stops` |
| `stage` | photo_stage |  |  |
| `angle` | photo_angle |  |  |
| `file_id` | uuid |  | → `files` |
| `taken_at` | timestamp with time zone |  |  |
| `lat` | double precision | yes |  |
| `lng` | double precision | yes |  |
| `taken_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `damage_marks`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `vehicle_id` | uuid |  | → `vehicles` |
| `order_id` | uuid | yes | → `orders` |
| `stage` | photo_stage |  |  |
| `zone` | text |  |  |
| `kind` | text |  |  |
| `severity` | text | yes |  |
| `photo_id` | uuid | yes | → `photos` |
| `note` | text | yes |  |
| `created_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `handovers`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid |  | → `orders` |
| `stop_id` | uuid | yes | → `transport_stops` |
| `kind` | text |  |  |
| `otp_challenge_id` | uuid | yes | → `otp_challenges` |
| `recipient_name` | text |  |  |
| `recipient_phone` | text | yes |  |
| `signature_file_id` | uuid | yes | → `files` |
| `confirmed_at` | timestamp with time zone |  | `now()` |
| `lat` | double precision | yes |  |
| `lng` | double precision | yes |  |
| `driver_user_id` | uuid | yes | → `users` |

### `handover_certificates`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('HC'::text)` |
| `handover_id` | uuid |  | → `handovers` |
| `order_id` | uuid |  | → `orders` |
| `pdf_file_id` | uuid | yes | → `files` |
| `verify_token` | text |  | `encode(gen_random_bytes(12), 'hex'::text)` |
| `issued_at` | timestamp with time zone |  | `now()` |

### `bays`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `location_id` | uuid |  | → `locations` |
| `code` | text |  |  |
| `zone` | text |  |  |
| `covered` | boolean |  | `true` |
| `suits` | body_type[] |  | `'{}'::body_type[]` |
| `status` | text |  | `'free'::text` |

### `storage_orders`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `order_id` | uuid |  | → `orders` |
| `warehouse_location_id` | uuid |  | → `locations` |
| `package_id` | uuid | yes | → `storage_packages` |
| `unit` | text |  |  |
| `qty` | integer |  |  |
| `start_date` | date |  |  |
| `end_date` | date | yes |  |
| `auto_renew` | boolean |  | `false` |
| `renew_payment_method_id` | uuid | yes | → `payment_methods` |
| `bay_id` | uuid | yes | → `bays` |
| `pickup_needed` | boolean |  | `false` |
| `linked_transport_order_id` | uuid | yes | → `orders` |

### `intake_inspections`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid |  | → `orders` |
| `vin_matched` | boolean |  |  |
| `plate_matched` | boolean |  |  |
| `odometer_km` | integer | yes |  |
| `fuel_level` | smallint | yes |  |
| `checklist` | jsonb |  |  |
| `bay_id` | uuid |  | → `bays` |
| `inspected_by` | uuid |  | → `users` |
| `inspected_at` | timestamp with time zone |  | `now()` |
| `customer_ack` | boolean |  | `false` |

### `exit_requests`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid |  | → `orders` |
| `type` | text |  |  |
| `reason` | text |  |  |
| `linked_order_id` | uuid | yes | → `orders` |
| `recipient_name` | text | yes |  |
| `recipient_phone` | text | yes |  |
| `scheduled_at` | timestamp with time zone | yes |  |
| `status` | text |  | `'requested'::text` |
| `amount_due_minor` | bigint |  | `0` |
| `handover_id` | uuid | yes | → `handovers` |
| `created_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `storage_renewals`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid |  | → `orders` |
| `period_start` | date |  |  |
| `period_end` | date |  |  |
| `amount_minor` | bigint |  |  |
| `status` | text |  | `'scheduled'::text` |
| `attempts` | smallint |  | `0` |
| `last_error` | text | yes |  |
| `grace_until` | date | yes |  |
| `daily_rate_minor` | bigint | yes |  |
| `payment_id` | uuid | yes | → `payments` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

## 0004_assessment_auctions_ownership.sql

### `assessment_jobs`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `trip_order_id` | uuid |  | → `orders` |
| `centre_tenant_id` | uuid | yes | → `tenants` |
| `centre_location_id` | uuid |  | → `locations` |
| `vehicle_id` | uuid |  | → `vehicles` |
| `requested_by_tenant_id` | uuid | yes | → `tenants` |
| `status` | text |  | `'expected'::text` |
| `total_minor` | bigint | yes |  |
| `report_file_id` | uuid | yes | → `files` |
| `assessor_user_id` | uuid | yes | → `users` |
| `arrived_at` | timestamp with time zone | yes |  |
| `submitted_at` | timestamp with time zone | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `assessment_lines`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `job_id` | uuid |  | → `assessment_jobs` |
| `zone` | text | yes |  |
| `part` | text |  |  |
| `action` | text |  |  |
| `parts_minor` | bigint |  | `0` |
| `labour_minor` | bigint |  | `0` |

### `auction_settings`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `tenant_id` | uuid |  | → `tenants` |
| `buyer_commission_bp` | integer |  | `250` |
| `seller_commission_bp` | integer |  | `250` |
| `deposit_individual_minor` | bigint |  | `500000` |
| `deposit_cap_multiplier` | integer |  | `50` |
| `payment_window_hours` | integer |  | `48` |
| `seller_decision_hours` | integer |  | `24` |
| `anti_snipe_sec` | integer |  | `120` |
| `close_interval_sec` | integer |  | `60` |
| `admin_fee_minor` | bigint |  | `0` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `auction_platform_rules`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | smallint |  | `1` |
| `max_commission_bp` | integer |  | `500` |
| `min_deposit_minor` | bigint |  | `200000` |
| `max_cap_multiplier` | integer |  | `50` |
| `company_bid_approval_minor` | bigint |  | `10000000` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `listing_requests`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('AR'::text)` |
| `provider_tenant_id` | uuid |  | → `tenants` |
| `source` | text |  |  |
| `seller_user_id` | uuid | yes | → `users` |
| `seller_tenant_id` | uuid | yes | → `tenants` |
| `vehicle_id` | uuid |  | → `vehicles` |
| `reserve_minor` | bigint | yes |  |
| `km` | integer | yes |  |
| `condition_note` | text | yes |  |
| `needs_transport` | boolean |  | `false` |
| `approval_status` | approval_status |  | `'not_required'::approval_status` |
| `proposed_event_id` | uuid | yes | → `auction_events` |
| `status` | text |  | `'new'::text` |
| `decline_reason` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `auction_events`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `title` | text |  |  |
| `format` | text |  | `'timed_staggered'::text` |
| `visibility` | text |  | `'both'::text` |
| `inspection_required` | boolean |  | `true` |
| `starts_at` | timestamp with time zone |  |  |
| `ends_at` | timestamp with time zone |  |  |
| `close_interval_sec` | integer |  | `60` |
| `anti_snipe_sec` | integer |  | `120` |
| `status` | text |  | `'draft'::text` |
| `suspended_reason` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `listings`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('AU'::text)` |
| `tenant_id` | uuid |  | → `tenants` |
| `event_id` | uuid | yes | → `auction_events` |
| `lot_no` | integer | yes |  |
| `listing_request_id` | uuid | yes | → `listing_requests` |
| `vehicle_id` | uuid |  | → `vehicles` |
| `source` | text |  |  |
| `seller_user_id` | uuid | yes | → `users` |
| `seller_tenant_id` | uuid | yes | → `tenants` |
| `start_minor` | bigint |  |  |
| `reserve_minor` | bigint | yes |  |
| `increment_minor` | bigint |  | `50000` |
| `location_kind` | text |  |  |
| `location_id` | uuid |  | → `locations` |
| `bay_id` | uuid | yes | → `bays` |
| `viewing_hours` | text | yes |  |
| `inspection` | jsonb | yes |  |
| `closes_at` | timestamp with time zone | yes |  |
| `current_bid_minor` | bigint | yes |  |
| `bid_count` | integer |  | `0` |
| `status` | text |  | `'requested'::text` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `bidder_profiles`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `user_id` | uuid | yes | → `users` |
| `bidder_tenant_id` | uuid | yes | → `tenants` |
| `kyc` | text |  |  |
| `kyc_verified_at` | timestamp with time zone | yes |  |
| `status` | text |  | `'pending'::text` |
| `blocked_reason` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `deposits`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `bidder_id` | uuid |  | → `bidder_profiles` |
| `auction_tenant_id` | uuid |  | → `tenants` |
| `event_id` | uuid | yes | → `auction_events` |
| `amount_minor` | bigint |  |  |
| `backing` | text |  |  |
| `payment_id` | uuid | yes | → `payments` |
| `status` | text |  | `'held'::text` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `bids`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | bigint |  |  |
| `listing_id` | uuid |  | → `listings` |
| `bidder_id` | uuid |  | → `bidder_profiles` |
| `placed_by` | uuid |  | → `users` |
| `amount_minor` | bigint |  |  |
| `needs_approval` | boolean |  | `false` |
| `approval_request_id` | uuid | yes | → `approval_requests` |
| `counted` | boolean |  | `true` |
| `ip` | inet | yes |  |
| `device_hash` | text | yes |  |
| `at` | timestamp with time zone |  | `now()` |
| `retracted_at` | timestamp with time zone | yes |  |

### `bid_retractions`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `bid_id` | bigint |  | → `bids` |
| `by_user_id` | uuid |  | → `users` |
| `reason` | text |  |  |
| `at` | timestamp with time zone |  | `now()` |

### `bid_flags`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `listing_id` | uuid |  | → `listings` |
| `kind` | text |  |  |
| `bidder_ids` | uuid[] |  |  |
| `status` | text |  | `'open'::text` |
| `created_at` | timestamp with time zone |  | `now()` |

### `sales`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `listing_id` | uuid |  | → `listings` |
| `order_id` | uuid | yes | → `orders` |
| `winner_bidder_id` | uuid | yes | → `bidder_profiles` |
| `hammer_minor` | bigint |  |  |
| `buyer_commission_minor` | bigint |  |  |
| `seller_commission_minor` | bigint |  |  |
| `platform_fee_minor` | bigint |  |  |
| `due_at` | timestamp with time zone | yes |  |
| `seller_decision_due_at` | timestamp with time zone | yes |  |
| `stage` | text |  | `'payment'::text` |
| `ownership_transfer_id` | uuid | yes | → `ownership_transfers` |
| `exit_request_id` | uuid | yes | → `exit_requests` |
| `transport_order_id` | uuid | yes | → `orders` |
| `second_offer_bidder_id` | uuid | yes | → `bidder_profiles` |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `ownership_doc_templates`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `tenant_id` | uuid |  | → `tenants` |
| `type` | text |  |  |
| `fee_minor` | bigint |  |  |
| `sla_hours` | integer |  |  |
| `documents` | jsonb |  |  |
| `active` | boolean |  | `true` |

### `ownership_transfers`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `order_id` | uuid |  | → `orders` |
| `type` | text |  |  |
| `seller_user_id` | uuid | yes | → `users` |
| `seller_tenant_id` | uuid | yes | → `tenants` |
| `seller_name` | text | yes |  |
| `buyer_user_id` | uuid | yes | → `users` |
| `buyer_tenant_id` | uuid | yes | → `tenants` |
| `buyer_name` | text | yes |  |
| `contract_price_minor` | bigint | yes |  |
| `sale_id` | uuid | yes | → `sales` |
| `attend_mode` | text |  | `'office'::text` |
| `status` | text |  | `'documents'::text` |
| `authority_ref` | text | yes |  |
| `transferred_at` | timestamp with time zone | yes |  |

### `ownership_documents`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid |  | → `ownership_transfers` |
| `doc_key` | text |  |  |
| `file_id` | uuid | yes | → `files` |
| `status` | text |  | `'missing'::text` |
| `note` | text | yes |  |

## 0005_money_claims.sql

### `payment_methods`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `user_id` | uuid | yes | → `users` |
| `tenant_id` | uuid | yes | → `tenants` |
| `method` | pay_method |  |  |
| `gateway_token` | text |  |  |
| `brand` | text | yes |  |
| `last4` | text | yes |  |
| `exp_month` | smallint | yes |  |
| `exp_year` | smallint | yes |  |
| `label` | text | yes |  |
| `is_default` | boolean |  | `false` |
| `created_at` | timestamp with time zone |  | `now()` |
| `deleted_at` | timestamp with time zone | yes |  |

### `addresses`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `user_id` | uuid |  | → `users` |
| `label` | text |  |  |
| `text` | text |  |  |
| `national_address_code` | text | yes |  |
| `national_address_verified_at` | timestamp with time zone | yes |  |
| `lat` | double precision | yes |  |
| `lng` | double precision | yes |  |
| `is_default` | boolean |  | `false` |
| `created_at` | timestamp with time zone |  | `now()` |

### `ledger_accounts`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `owner_type` | text |  |  |
| `tenant_id` | uuid | yes | → `tenants` |
| `user_id` | uuid | yes | → `users` |
| `provider_customer_id` | uuid | yes | → `provider_customers` |
| `kind` | text |  |  |
| `currency` | character |  | `'SAR'::bpchar` |
| `created_at` | timestamp with time zone |  | `now()` |

### `ledger_transactions`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `kind` | text |  |  |
| `ref_type` | text | yes |  |
| `ref_id` | uuid | yes |  |
| `ref_code` | text | yes |  |
| `memo` | text | yes |  |
| `idempotency_key` | text | yes |  |
| `created_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |

### `ledger_entries`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | bigint |  |  |
| `transaction_id` | uuid |  | → `ledger_transactions` |
| `account_id` | uuid |  | → `ledger_accounts` |
| `debit_minor` | bigint |  | `0` |
| `credit_minor` | bigint |  | `0` |
| `created_at` | timestamp with time zone |  | `now()` |

### `payments`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `order_id` | uuid | yes | → `orders` |
| `purpose` | text |  | `'order'::text` |
| `payer_user_id` | uuid | yes | → `users` |
| `payer_tenant_id` | uuid | yes | → `tenants` |
| `method` | pay_method |  |  |
| `payment_method_id` | uuid | yes | → `payment_methods` |
| `amount_minor` | bigint |  |  |
| `wallet_part_minor` | bigint |  | `0` |
| `gateway_ref` | text | yes |  |
| `status` | payment_status |  | `'initiated'::payment_status` |
| `failure_reason` | text | yes |  |
| `captured_at` | timestamp with time zone | yes |  |
| `idempotency_key` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `refunds`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `payment_id` | uuid | yes | → `payments` |
| `order_id` | uuid | yes | → `orders` |
| `user_id` | uuid | yes | → `users` |
| `amount_minor` | bigint |  |  |
| `destination` | text |  |  |
| `reason` | text |  |  |
| `gateway_ref` | text | yes |  |
| `status` | text |  | `'requested'::text` |
| `requested_by` | uuid | yes | → `users` |
| `created_at` | timestamp with time zone |  | `now()` |
| `completed_at` | timestamp with time zone | yes |  |

### `credit_accounts`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `tenant_id` | uuid |  | → `tenants` |
| `limit_minor` | bigint |  |  |
| `terms_days` | integer |  | `30` |
| `status` | text |  | `'active'::text` |
| `approved_by` | uuid | yes | → `users` |
| `approved_at` | timestamp with time zone | yes |  |

### `invoices`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('IN'::text)` |
| `kind` | invoice_kind |  |  |
| `issuer_tenant_id` | uuid | yes | → `tenants` |
| `buyer_tenant_id` | uuid | yes | → `tenants` |
| `buyer_user_id` | uuid | yes | → `users` |
| `buyer_customer_id` | uuid | yes | → `provider_customers` |
| `buyer_name` | text |  |  |
| `buyer_vat_number` | text | yes |  |
| `buyer_address` | text | yes |  |
| `order_id` | uuid | yes | → `orders` |
| `period_start` | date | yes |  |
| `period_end` | date | yes |  |
| `issued_at` | timestamp with time zone |  | `now()` |
| `supply_date` | date | yes |  |
| `due_date` | date | yes |  |
| `subtotal_minor` | bigint |  |  |
| `vat_minor` | bigint |  |  |
| `total_minor` | bigint |  |  |
| `credited_invoice_id` | uuid | yes | → `invoices` |
| `cost_centre_id` | uuid | yes | → `cost_centres` |
| `status` | text |  | `'issued'::text` |
| `zatca_status` | zatca_status |  | `'queued'::zatca_status` |
| `zatca_uuid` | uuid |  | `gen_random_uuid()` |
| `zatca_icv` | bigint | yes |  |
| `zatca_pih` | text | yes |  |
| `zatca_hash` | text | yes |  |
| `zatca_qr` | text | yes |  |
| `pdf_file_id` | uuid | yes | → `files` |
| `xml_file_id` | uuid | yes | → `files` |
| `created_at` | timestamp with time zone |  | `now()` |

### `invoice_lines`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `invoice_id` | uuid |  | → `invoices` |
| `line_no` | smallint |  |  |
| `description` | text |  |  |
| `order_id` | uuid | yes | → `orders` |
| `quantity` | numeric |  | `1` |
| `unit_price_minor` | bigint |  |  |
| `discount_minor` | bigint |  | `0` |
| `taxable_minor` | bigint |  |  |
| `vat_rate_bp` | integer |  | `1500` |
| `vat_minor` | bigint |  |  |
| `total_minor` | bigint |  |  |

### `statements`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `ref` | text |  |  |
| `tenant_id` | uuid |  | → `tenants` |
| `period_start` | date |  |  |
| `period_end` | date |  |  |
| `opening_minor` | bigint |  |  |
| `invoices_minor` | bigint |  |  |
| `credits_minor` | bigint |  |  |
| `closing_minor` | bigint |  |  |
| `aging` | jsonb |  |  |
| `by_cost_centre` | jsonb |  |  |
| `pdf_file_id` | uuid | yes | → `files` |
| `created_at` | timestamp with time zone |  | `now()` |

### `settlements`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('SE'::text)` |
| `provider_tenant_id` | uuid |  | → `tenants` |
| `period_start` | date |  |  |
| `period_end` | date |  |  |
| `gross_minor` | bigint |  |  |
| `fees_minor` | bigint |  |  |
| `claims_held_minor` | bigint |  |  |
| `adjustments_minor` | bigint |  | `0` |
| `net_minor` | bigint |  |  |
| `status` | text |  | `'draft'::text` |
| `approved_by` | uuid | yes | → `users` |
| `approved_at` | timestamp with time zone | yes |  |
| `gateway_ref` | text | yes |  |
| `iban_last4` | text | yes |  |
| `fee_invoice_id` | uuid | yes | → `invoices` |
| `created_at` | timestamp with time zone |  | `now()` |

### `settlement_lines`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `settlement_id` | uuid |  | → `settlements` |
| `kind` | text |  |  |
| `order_id` | uuid | yes | → `orders` |
| `ref_code` | text | yes |  |
| `amount_minor` | bigint |  |  |

### `claims`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('CL'::text)` |
| `order_id` | uuid |  | → `orders` |
| `claimant_user_id` | uuid | yes | → `users` |
| `claimant_tenant_id` | uuid | yes | → `tenants` |
| `provider_tenant_id` | uuid |  | → `tenants` |
| `type` | text |  |  |
| `description` | text |  |  |
| `zones` | text[] |  | `'{}'::text[]` |
| `requested_minor` | bigint |  |  |
| `hold_transaction_id` | uuid | yes | → `ledger_transactions` |
| `status` | claim_status |  | `'new'::claim_status` |
| `provider_response` | text | yes |  |
| `provider_responded_at` | timestamp with time zone | yes |  |
| `deadline_at` | timestamp with time zone |  |  |
| `opened_at` | timestamp with time zone |  | `now()` |
| `closed_at` | timestamp with time zone | yes |  |

### `claim_evidence`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `claim_id` | uuid |  | → `claims` |
| `by_party` | text |  |  |
| `photo_id` | uuid | yes | → `photos` |
| `file_id` | uuid | yes | → `files` |
| `angle` | photo_angle | yes |  |
| `note` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `claim_decisions`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `claim_id` | uuid |  | → `claims` |
| `level` | smallint |  |  |
| `decided_by` | uuid |  | → `users` |
| `outcome` | text |  |  |
| `amount_minor` | bigint |  | `0` |
| `reasoning` | text |  |  |
| `destination` | text | yes |  |
| `decided_at` | timestamp with time zone |  | `now()` |
| `appeal_until` | timestamp with time zone | yes |  |
| `customer_action` | text | yes |  |
| `customer_action_at` | timestamp with time zone | yes |  |
| `appeal_reason` | text | yes |  |

## 0006_support_notifications_gateway_audit.sql

### `tickets`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('SP'::text)` |
| `tenant_id` | uuid | yes | → `tenants` |
| `requester_user_id` | uuid | yes | → `users` |
| `requester_name` | text | yes |  |
| `requester_contact` | text | yes |  |
| `category` | text |  |  |
| `subject` | text |  |  |
| `linked_ref_type` | text | yes |  |
| `linked_ref_id` | uuid | yes |  |
| `linked_ref_code` | text | yes |  |
| `priority` | text |  | `'normal'::text` |
| `status` | ticket_status |  | `'open'::ticket_status` |
| `allow_view` | boolean |  | `false` |
| `assignee_id` | uuid | yes | → `users` |
| `sla_due_at` | timestamp with time zone | yes |  |
| `first_response_at` | timestamp with time zone | yes |  |
| `csat` | smallint | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |
| `closed_at` | timestamp with time zone | yes |  |

### `ticket_messages`  ·  RLS ✓ (2)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `ticket_id` | uuid |  | → `tickets` |
| `author_user_id` | uuid | yes | → `users` |
| `author_label` | text | yes |  |
| `body` | text |  |  |
| `internal` | boolean |  | `false` |
| `attachments` | uuid[] |  | `'{}'::uuid[]` |
| `created_at` | timestamp with time zone |  | `now()` |

### `impersonation_sessions`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `ref` | text |  |  |
| `admin_user_id` | uuid |  | → `users` |
| `tenant_id` | uuid | yes | → `tenants` |
| `target_user_id` | uuid | yes | → `users` |
| `ticket_id` | uuid |  | → `tickets` |
| `reason` | text |  |  |
| `scope` | text |  | `'read'::text` |
| `approved_by` | uuid | yes | → `users` |
| `started_at` | timestamp with time zone |  | `now()` |
| `expires_at` | timestamp with time zone |  |  |
| `ended_at` | timestamp with time zone | yes |  |

### `quote_requests`  ·  RLS ✓ (0)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `code` | text |  | `app.next_code('QT'::text)` |
| `audience` | text |  |  |
| `contact_name` | text |  |  |
| `org_name` | text | yes |  |
| `cr_number` | text | yes |  |
| `phone` | text |  |  |
| `email` | citext | yes |  |
| `services` | service_kind[] |  | `'{}'::service_kind[]` |
| `plan_interest` | text | yes |  |
| `volume` | text | yes |  |
| `cities` | text | yes |  |
| `notes` | text | yes |  |
| `status` | text |  | `'new'::text` |
| `owner_user_id` | uuid | yes | → `users` |
| `ticket_id` | uuid | yes | → `tickets` |
| `quote_file_id` | uuid | yes | → `files` |
| `quoted_at` | timestamp with time zone | yes |  |
| `valid_until` | date | yes |  |
| `won_tenant_id` | uuid | yes | → `tenants` |
| `consent_privacy` | boolean |  | `true` |
| `source_ip` | inet | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `notification_templates`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `event` | text |  |  |
| `channel` | channel |  |  |
| `locale` | text |  | `'ar'::text` |
| `subject` | text | yes |  |
| `body` | text |  |  |
| `email_component` | text | yes |  |
| `mandatory` | boolean |  | `false` |
| `active` | boolean |  | `true` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `notification_prefs`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `user_id` | uuid |  | → `users` |
| `event` | text |  |  |
| `channel` | channel |  |  |
| `enabled` | boolean |  |  |

### `notifications`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `user_id` | uuid |  | → `users` |
| `tenant_id` | uuid | yes | → `tenants` |
| `event` | text |  |  |
| `title` | text |  |  |
| `body` | text |  |  |
| `link` | text | yes |  |
| `ref_code` | text | yes |  |
| `read_at` | timestamp with time zone | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `outbound_messages`  ·  RLS —
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `channel` | channel |  |  |
| `user_id` | uuid | yes | → `users` |
| `tenant_id` | uuid | yes | → `tenants` |
| `to_address` | text |  |  |
| `event` | text |  |  |
| `template_id` | uuid | yes | → `notification_templates` |
| `vendor` | text |  |  |
| `vendor_message_id` | text | yes |  |
| `status` | text |  | `'queued'::text` |
| `error` | text | yes |  |
| `gateway_call_id` | text | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `updated_at` | timestamp with time zone |  | `now()` |

### `gateway_connectors`  ·  RLS ✓ (0)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `key` | text |  |  |
| `name` | text |  |  |
| `capability` | text |  |  |
| `adapter` | text |  |  |
| `environment` | text |  | `'sandbox'::text` |
| `status` | text |  | `'disconnected'::text` |
| `config` | jsonb |  | `'{}'::jsonb` |
| `secret_ref` | text | yes |  |
| `key_suffix` | text | yes |  |
| `updated_at` | timestamp with time zone |  | `now()` |

### `gateway_route_policies`  ·  RLS ✓ (0)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `route` | text |  |  |
| `connector_key` | text |  | → `gateway_connectors` |
| `rate_limit` | text | yes |  |
| `timeout_ms` | integer |  |  |
| `retries` | smallint |  | `0` |
| `backoff` | text | yes |  |
| `fallback` | text | yes |  |
| `idempotency` | text | yes |  |
| `active` | boolean |  | `true` |

### `gateway_call_logs`  ·  RLS —
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | text |  |  |
| `route` | text |  |  |
| `connector_key` | text |  |  |
| `tenant_id` | uuid | yes |  |
| `status_code` | integer | yes |  |
| `ok` | boolean |  |  |
| `duration_ms` | integer | yes |  |
| `attempt` | smallint |  | `1` |
| `request_redacted` | jsonb | yes |  |
| `response_redacted` | jsonb | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |

### `gateway_webhooks`  ·  RLS ✓ (0)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | uuid |  | `gen_random_uuid()` |
| `vendor` | text |  |  |
| `vendor_event_id` | text |  |  |
| `type` | text |  |  |
| `signature_ok` | boolean |  |  |
| `payload` | jsonb |  |  |
| `received_at` | timestamp with time zone |  | `now()` |
| `processed_at` | timestamp with time zone | yes |  |
| `error` | text | yes |  |

### `outbox_events`  ·  RLS —
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `id` | bigint |  |  |
| `topic` | text |  |  |
| `aggregate_type` | text |  |  |
| `aggregate_id` | uuid |  |  |
| `tenant_ids` | uuid[] |  | `'{}'::uuid[]` |
| `payload` | jsonb |  |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `published_at` | timestamp with time zone | yes |  |
| `attempts` | smallint |  | `0` |

### `idempotency_keys`  ·  RLS —
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `key` | text |  |  |
| `scope` | text |  |  |
| `response` | jsonb | yes |  |
| `status_code` | integer | yes |  |
| `created_at` | timestamp with time zone |  | `now()` |
| `expires_at` | timestamp with time zone |  | `(now() + '24:00:00'::interval)` |

### `audit_events`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `seq` | bigint |  |  |
| `ref` | text |  | `((((('AUD-'::text \|\| to_char((now() AT TIME ZONE 'Asia/…` |
| `at` | timestamp with time zone |  | `now()` |
| `actor_type` | text |  |  |
| `actor_user_id` | uuid | yes | → `users` |
| `actor_label` | text | yes |  |
| `api_key_id` | uuid | yes | → `api_keys` |
| `impersonation_session_id` | uuid | yes | → `impersonation_sessions` |
| `tenant_id` | uuid | yes | → `tenants` |
| `category` | text |  |  |
| `action` | text |  |  |
| `object_type` | text | yes |  |
| `object_id` | uuid | yes |  |
| `object_ref` | text | yes |  |
| `result` | text |  |  |
| `ip` | inet | yes |  |
| `device` | text | yes |  |
| `reason` | text | yes |  |
| `diff` | jsonb | yes |  |
| `details` | text | yes |  |
| `prev_hash` | text | yes |  |
| `hash` | text |  | `''::text` |

## 0007_rls_grants.sql

## 0008_fix_bidder_rls_recursion.sql

## 0009_auction_watchlist.sql

### `auction_watchlist`  ·  RLS ✓ (1)
| Column | Type | Null | Default / FK |
|---|---|---|---|
| `user_id` | uuid |  | → `users` |
| `listing_id` | uuid |  | → `listings` |
| `created_at` | timestamp with time zone |  | `now()` |

## 0010_admin_code_sequences_read.sql


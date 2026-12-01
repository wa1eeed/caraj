-- Current sql file was generated after introspecting the database
-- If you want to run this migration please uncomment this code before executing migrations
/*
CREATE TYPE "public"."approval_status" AS ENUM('not_required', 'pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."body_type" AS ENUM('sedan', 'hatchback', 'suv', 'pickup', 'van', 'truck', 'coupe');--> statement-breakpoint
CREATE TYPE "public"."channel" AS ENUM('in_app', 'sms', 'email', 'push');--> statement-breakpoint
CREATE TYPE "public"."claim_status" AS ENUM('new', 'awaiting_provider', 'awaiting_decision', 'decided', 'appealed', 'closed', 'rejected', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."customer_confirmation" AS ENUM('not_required', 'pending', 'confirmed', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."customer_kind" AS ENUM('company', 'individual', 'external');--> statement-breakpoint
CREATE TYPE "public"."feature_type" AS ENUM('boolean', 'limit', 'monthly_limit', 'metered');--> statement-breakpoint
CREATE TYPE "public"."fee_model" AS ENUM('per_order', 'monthly', 'both');--> statement-breakpoint
CREATE TYPE "public"."file_status" AS ENUM('pending', 'scanning', 'ready', 'infected', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."fuel_type" AS ENUM('petrol', 'diesel', 'hybrid', 'ev');--> statement-breakpoint
CREATE TYPE "public"."invoice_kind" AS ENUM('customer_b2b', 'customer_b2c', 'platform_fee', 'storage_monthly', 'auction_buyer', 'auction_seller', 'credit_note');--> statement-breakpoint
CREATE TYPE "public"."location_type" AS ENUM('warehouse', 'assessment_centre', 'workshop', 'auction_yard', 'other');--> statement-breakpoint
CREATE TYPE "public"."module_key" AS ENUM('transport', 'storage', 'auction', 'ownership', 'assessment');--> statement-breakpoint
CREATE TYPE "public"."module_state" AS ENUM('off', 'review', 'on');--> statement-breakpoint
CREATE TYPE "public"."order_source" AS ENUM('web', 'app', 'bulk', 'api', 'provider_manual', 'auction');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('draft', 'awaiting_approval', 'awaiting_customer', 'pending_provider', 'accepted', 'assigned', 'in_progress', 'delivered', 'completed', 'cancelled', 'rejected', 'expired');--> statement-breakpoint
CREATE TYPE "public"."otp_purpose" AS ENUM('login', 'signup', 'mfa', 'handover', 'phone_change', 'consent', 'exit', 'driver_invite');--> statement-breakpoint
CREATE TYPE "public"."pay_method" AS ENUM('mada', 'apple_pay', 'stc_pay', 'card', 'wallet', 'credit', 'bank_transfer', 'cash_recorded');--> statement-breakpoint
CREATE TYPE "public"."payment_mode" AS ENUM('escrow', 'credit', 'pay_at_exit', 'offline_recorded');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('initiated', 'authorized', 'captured', 'partially_refunded', 'refunded', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."photo_angle" AS ENUM('front', 'back', 'left', 'right', 'front_left', 'front_right', 'rear_left', 'rear_right', 'odometer', 'fuel', 'interior', 'damage', 'document', 'other');--> statement-breakpoint
CREATE TYPE "public"."photo_stage" AS ENUM('pickup', 'delivery', 'intake', 'exit', 'assessment', 'listing', 'claim', 'garage');--> statement-breakpoint
CREATE TYPE "public"."plate_type" AS ENUM('private', 'transport', 'truck', 'motorcycle', 'diplomatic', 'temporary');--> statement-breakpoint
CREATE TYPE "public"."role_scope" AS ENUM('platform', 'tenant');--> statement-breakpoint
CREATE TYPE "public"."service_kind" AS ENUM('transport', 'storage', 'auction', 'ownership', 'assessment');--> statement-breakpoint
CREATE TYPE "public"."tenant_status" AS ENUM('pending', 'active', 'suspended', 'closed');--> statement-breakpoint
CREATE TYPE "public"."tenant_type" AS ENUM('company', 'provider');--> statement-breakpoint
CREATE TYPE "public"."ticket_status" AS ENUM('open', 'pending_customer', 'resolved', 'closed');--> statement-breakpoint
CREATE TYPE "public"."transmission_type" AS ENUM('auto', 'manual');--> statement-breakpoint
CREATE TYPE "public"."user_status" AS ENUM('active', 'locked', 'suspended', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."zatca_status" AS ENUM('draft', 'queued', 'reported', 'cleared', 'rejected', 'not_applicable');--> statement-breakpoint
CREATE TABLE "trims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"model_id" uuid NOT NULL,
	"name" text NOT NULL,
	"year_from" smallint NOT NULL,
	"year_to" smallint,
	"body_type" "body_type" NOT NULL,
	"fuel" "fuel_type" NOT NULL,
	"transmission" "transmission_type" NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "trims_model_id_name_year_from_key" UNIQUE("model_id","name","year_from")
);
--> statement-breakpoint
ALTER TABLE "trims" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tenant_addons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"addon_id" uuid NOT NULL,
	"starts_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone,
	"activated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tenant_addons" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "features" (
	"key" text PRIMARY KEY NOT NULL,
	"name_ar" text NOT NULL,
	"module" text NOT NULL,
	"type" "feature_type" NOT NULL,
	"unit_ar" text,
	CONSTRAINT "features_module_check" CHECK (module = ANY (ARRAY['transport'::text, 'storage'::text, 'auction'::text, 'ownership'::text, 'assessment'::text, 'general'::text]))
);
--> statement-breakpoint
ALTER TABLE "features" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "platform_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('US'::text) NOT NULL,
	"phone" text NOT NULL,
	"phone_verified_at" timestamp with time zone,
	"email" "citext",
	"email_verified_at" timestamp with time zone,
	"name" text NOT NULL,
	"password_hash" text,
	"national_id_enc" "bytea",
	"national_id_last4" text,
	"nafath_verified_at" timestamp with time zone,
	"locale" text DEFAULT 'ar' NOT NULL,
	"status" "user_status" DEFAULT 'active' NOT NULL,
	"is_platform_staff" boolean DEFAULT false NOT NULL,
	"mfa_required" boolean DEFAULT false NOT NULL,
	"failed_otp_count" smallint DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"last_login_at" timestamp with time zone,
	"avatar_file_id" uuid,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_code_key" UNIQUE("code"),
	CONSTRAINT "users_phone_key" UNIQUE("phone"),
	CONSTRAINT "users_email_key" UNIQUE("email"),
	CONSTRAINT "users_locale_check" CHECK (locale = ANY (ARRAY['ar'::text, 'en'::text])),
	CONSTRAINT "users_phone_check" CHECK ((phone ~ '^\+9665[0-9]{8}$'::text) OR (phone ~ '^\+[1-9][0-9]{7,14}$'::text))
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "devices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"name" text,
	"push_token" text,
	"trusted" boolean DEFAULT false NOT NULL,
	"last_seen_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "devices_platform_check" CHECK (platform = ANY (ARRAY['web'::text, 'ios'::text, 'android'::text]))
);
--> statement-breakpoint
ALTER TABLE "devices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "brands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "brands_name_ar_key" UNIQUE("name_ar"),
	CONSTRAINT "brands_name_en_key" UNIQUE("name_en")
);
--> statement-breakpoint
ALTER TABLE "brands" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "models" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"brand_id" uuid NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "models_brand_id_name_en_key" UNIQUE("brand_id","name_en")
);
--> statement-breakpoint
ALTER TABLE "models" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "legal_acceptances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"user_id" uuid,
	"tenant_id" uuid,
	"signed_by" uuid,
	"nafath_ref" text,
	"ip" "inet",
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "legal_acceptances_check" CHECK ((user_id IS NOT NULL) OR (tenant_id IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "legal_acceptances" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('VH'::text) NOT NULL,
	"owner_tenant_id" uuid,
	"owner_user_id" uuid,
	"owner_customer_id" uuid,
	"trim_id" uuid,
	"make_text" text,
	"year" smallint NOT NULL,
	"color" text,
	"vin" text,
	"plate_letters" text,
	"plate_digits" text,
	"plate_type" "plate_type" DEFAULT 'private' NOT NULL,
	"odometer_km" integer,
	"registration_expires_on" date,
	"insurance_expires_on" date,
	"cost_centre_id" uuid,
	"status" text DEFAULT 'with_owner' NOT NULL,
	"estimated_value_minor" bigint,
	"cover_file_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_code_key" UNIQUE("code"),
	CONSTRAINT "vehicles_check" CHECK (num_nonnulls(owner_tenant_id, owner_user_id, owner_customer_id) = 1),
	CONSTRAINT "vehicles_plate_digits_check" CHECK (plate_digits ~ '^[0-9]{1,4}$'::text),
	CONSTRAINT "vehicles_plate_letters_check" CHECK (plate_letters ~ '^[A-Z]{1,3}$'::text),
	CONSTRAINT "vehicles_status_check" CHECK (status = ANY (ARRAY['with_owner'::text, 'in_warehouse'::text, 'in_transit'::text, 'at_assessment'::text, 'in_auction'::text, 'sold'::text, 'archived'::text])),
	CONSTRAINT "vehicles_vin_check" CHECK ((vin IS NULL) OR (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'::text)),
	CONSTRAINT "vehicles_year_check" CHECK ((year >= 1980) AND (year <= 2100))
);
--> statement-breakpoint
ALTER TABLE "vehicles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "application_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"type" text NOT NULL,
	"file_id" uuid,
	"auto_check" text DEFAULT 'none' NOT NULL,
	"status" text DEFAULT 'uploaded' NOT NULL,
	"reviewer_note" text,
	"expires_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "application_documents_application_id_type_key" UNIQUE("application_id","type"),
	CONSTRAINT "application_documents_auto_check_check" CHECK (auto_check = ANY (ARRAY['wathq'::text, 'national_address'::text, 'none'::text])),
	CONSTRAINT "application_documents_status_check" CHECK (status = ANY (ARRAY['missing'::text, 'uploaded'::text, 'ok'::text, 'rejected'::text])),
	CONSTRAINT "application_documents_type_check" CHECK (type = ANY (ARRAY['cr'::text, 'vat_cert'::text, 'national_address'::text, 'iban_letter'::text, 'insurance'::text, 'signatory_id'::text, 'authorization_letter'::text, 'activity_licence'::text, 'other'::text]))
);
--> statement-breakpoint
ALTER TABLE "application_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tenant_overrides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"feature_key" text NOT NULL,
	"enabled" boolean,
	"limit_value" bigint,
	"price_minor" bigint,
	"reason" text NOT NULL,
	"expires_at" timestamp with time zone,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tenant_overrides" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "vehicle_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "vehicle_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"vehicle_id" uuid NOT NULL,
	"type" text NOT NULL,
	"ref_type" text,
	"ref_id" uuid,
	"ref_code" text,
	"actor_user_id" uuid,
	"actor_label" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicle_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform_fees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service" "service_kind" NOT NULL,
	"kind" text NOT NULL,
	"fixed_minor" bigint,
	"percent_bp" integer,
	"charged_to" text DEFAULT 'provider' NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_fees_charged_to_check" CHECK (charged_to = ANY (ARRAY['provider'::text, 'customer'::text])),
	CONSTRAINT "platform_fees_check" CHECK (((kind = 'fixed'::text) AND (fixed_minor IS NOT NULL)) OR ((kind = 'percent'::text) AND (percent_bp IS NOT NULL))),
	CONSTRAINT "platform_fees_kind_check" CHECK (kind = ANY (ARRAY['fixed'::text, 'percent'::text]))
);
--> statement-breakpoint
ALTER TABLE "platform_fees" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "transport_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"from_city_id" uuid NOT NULL,
	"to_city_id" uuid NOT NULL,
	"price_sedan_minor" bigint NOT NULL,
	"price_suv_minor" bigint NOT NULL,
	"price_assessment_roundtrip_minor" bigint,
	"vat_inclusive" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transport_rates_tenant_id_from_city_id_to_city_id_key" UNIQUE("tenant_id","from_city_id","to_city_id")
);
--> statement-breakpoint
ALTER TABLE "transport_rates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "approval_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"seq" smallint NOT NULL,
	"role_key" text NOT NULL,
	"approver_id" uuid,
	"decision" "approval_status" DEFAULT 'pending' NOT NULL,
	"note" text,
	"decided_at" timestamp with time zone,
	CONSTRAINT "approval_steps_request_id_seq_key" UNIQUE("request_id","seq")
);
--> statement-breakpoint
ALTER TABLE "approval_steps" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "bulk_rows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"row_no" integer NOT NULL,
	"data" jsonb NOT NULL,
	"errors" text[] DEFAULT '{""}' NOT NULL,
	"order_id" uuid,
	CONSTRAINT "bulk_rows_batch_id_row_no_key" UNIQUE("batch_id","row_no")
);
--> statement-breakpoint
ALTER TABLE "bulk_rows" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "bulk_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"title" text,
	"source_file_id" uuid,
	"service" "service_kind" NOT NULL,
	"rows_total" integer DEFAULT 0 NOT NULL,
	"rows_valid" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'validating' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bulk_batches_status_check" CHECK (status = ANY (ARRAY['validating'::text, 'ready'::text, 'awaiting_approval'::text, 'submitted'::text, 'partially_failed'::text, 'done'::text, 'cancelled'::text]))
);
--> statement-breakpoint
ALTER TABLE "bulk_batches" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"order_id" uuid,
	"stop_id" uuid,
	"stage" "photo_stage" NOT NULL,
	"angle" "photo_angle" NOT NULL,
	"file_id" uuid NOT NULL,
	"taken_at" timestamp with time zone NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"taken_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "photos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "damage_marks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"order_id" uuid,
	"stage" "photo_stage" NOT NULL,
	"zone" text NOT NULL,
	"kind" text NOT NULL,
	"severity" text,
	"photo_id" uuid,
	"note" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "damage_marks_kind_check" CHECK (kind = ANY (ARRAY['scratch'::text, 'dent'::text, 'crack'::text, 'missing'::text, 'other'::text])),
	CONSTRAINT "damage_marks_severity_check" CHECK (severity = ANY (ARRAY['minor'::text, 'moderate'::text, 'major'::text]))
);
--> statement-breakpoint
ALTER TABLE "damage_marks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "driver_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"national_id_last4" text,
	"truck_id" uuid,
	"branch_id" uuid,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"user_id" uuid,
	"invited_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "driver_invites_token_hash_key" UNIQUE("token_hash"),
	CONSTRAINT "driver_invites_status_check" CHECK (status = ANY (ARRAY['sent'::text, 'accepted'::text, 'approved'::text, 'expired'::text, 'revoked'::text]))
);
--> statement-breakpoint
ALTER TABLE "driver_invites" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "bays" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"location_id" uuid NOT NULL,
	"code" text NOT NULL,
	"zone" text NOT NULL,
	"covered" boolean DEFAULT true NOT NULL,
	"suits" "body_type"[] DEFAULT '{""}' NOT NULL,
	"status" text DEFAULT 'free' NOT NULL,
	CONSTRAINT "bays_location_id_code_key" UNIQUE("location_id","code"),
	CONSTRAINT "bays_status_check" CHECK (status = ANY (ARRAY['free'::text, 'occupied'::text, 'reserved'::text, 'out_temporarily'::text, 'maintenance'::text]))
);
--> statement-breakpoint
ALTER TABLE "bays" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "assessment_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trip_order_id" uuid NOT NULL,
	"centre_tenant_id" uuid,
	"centre_location_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"requested_by_tenant_id" uuid,
	"status" text DEFAULT 'expected' NOT NULL,
	"total_minor" bigint,
	"report_file_id" uuid,
	"assessor_user_id" uuid,
	"arrived_at" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assessment_jobs_status_check" CHECK (status = ANY (ARRAY['expected'::text, 'arrived'::text, 'estimating'::text, 'submitted'::text, 'handed_back'::text, 'cancelled'::text]))
);
--> statement-breakpoint
ALTER TABLE "assessment_jobs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "listing_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('AR'::text) NOT NULL,
	"provider_tenant_id" uuid NOT NULL,
	"source" text NOT NULL,
	"seller_user_id" uuid,
	"seller_tenant_id" uuid,
	"vehicle_id" uuid NOT NULL,
	"reserve_minor" bigint,
	"km" integer,
	"condition_note" text,
	"needs_transport" boolean DEFAULT false NOT NULL,
	"approval_status" "approval_status" DEFAULT 'not_required' NOT NULL,
	"proposed_event_id" uuid,
	"status" text DEFAULT 'new' NOT NULL,
	"decline_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listing_requests_code_key" UNIQUE("code"),
	CONSTRAINT "listing_requests_check" CHECK ((seller_user_id IS NOT NULL) OR (seller_tenant_id IS NOT NULL)),
	CONSTRAINT "listing_requests_source_check" CHECK (source = ANY (ARRAY['individual_app'::text, 'company_consignment'::text, 'provider_stock'::text])),
	CONSTRAINT "listing_requests_status_check" CHECK (status = ANY (ARRAY['new'::text, 'inspection_booked'::text, 'need_more_photos'::text, 'accepted'::text, 'declined'::text, 'listed'::text, 'withdrawn'::text]))
);
--> statement-breakpoint
ALTER TABLE "listing_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sales" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"order_id" uuid,
	"winner_bidder_id" uuid,
	"hammer_minor" bigint NOT NULL,
	"buyer_commission_minor" bigint NOT NULL,
	"seller_commission_minor" bigint NOT NULL,
	"platform_fee_minor" bigint NOT NULL,
	"due_at" timestamp with time zone,
	"seller_decision_due_at" timestamp with time zone,
	"stage" text DEFAULT 'payment' NOT NULL,
	"ownership_transfer_id" uuid,
	"exit_request_id" uuid,
	"transport_order_id" uuid,
	"second_offer_bidder_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sales_listing_id_key" UNIQUE("listing_id"),
	CONSTRAINT "sales_stage_check" CHECK (stage = ANY (ARRAY['seller_decision'::text, 'payment'::text, 'ownership'::text, 'delivery'::text, 'seller_payout'::text, 'done'::text, 'defaulted'::text, 'cancelled'::text]))
);
--> statement-breakpoint
ALTER TABLE "sales" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "deposits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bidder_id" uuid NOT NULL,
	"auction_tenant_id" uuid NOT NULL,
	"event_id" uuid,
	"amount_minor" bigint NOT NULL,
	"backing" text NOT NULL,
	"payment_id" uuid,
	"status" text DEFAULT 'held' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deposits_backing_check" CHECK (backing = ANY (ARRAY['payment'::text, 'credit_limit'::text])),
	CONSTRAINT "deposits_status_check" CHECK (status = ANY (ARRAY['held'::text, 'applied'::text, 'refunded'::text, 'forfeited'::text]))
);
--> statement-breakpoint
ALTER TABLE "deposits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ledger_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_type" text NOT NULL,
	"tenant_id" uuid,
	"user_id" uuid,
	"provider_customer_id" uuid,
	"kind" text NOT NULL,
	"currency" char(3) DEFAULT 'SAR' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ledger_accounts_check" CHECK (((owner_type = 'platform'::text) AND (num_nonnulls(tenant_id, user_id, provider_customer_id) = 0)) OR ((owner_type = 'tenant'::text) AND (tenant_id IS NOT NULL)) OR ((owner_type = 'user'::text) AND (user_id IS NOT NULL)) OR ((owner_type = 'provider_customer'::text) AND (provider_customer_id IS NOT NULL))),
	CONSTRAINT "ledger_accounts_kind_check" CHECK (kind = ANY (ARRAY['wallet'::text, 'escrow'::text, 'receivable'::text, 'payable'::text, 'revenue'::text, 'vat_output'::text, 'vat_input'::text, 'claims_hold'::text, 'credit_receivable'::text, 'gateway_clearing'::text, 'refunds_payable'::text, 'deposits_held'::text, 'bank'::text])),
	CONSTRAINT "ledger_accounts_owner_type_check" CHECK (owner_type = ANY (ARRAY['platform'::text, 'tenant'::text, 'user'::text, 'provider_customer'::text]))
);
--> statement-breakpoint
ALTER TABLE "ledger_accounts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('IN'::text) NOT NULL,
	"kind" "invoice_kind" NOT NULL,
	"issuer_tenant_id" uuid,
	"buyer_tenant_id" uuid,
	"buyer_user_id" uuid,
	"buyer_customer_id" uuid,
	"buyer_name" text NOT NULL,
	"buyer_vat_number" text,
	"buyer_address" text,
	"order_id" uuid,
	"period_start" date,
	"period_end" date,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"supply_date" date,
	"due_date" date,
	"subtotal_minor" bigint NOT NULL,
	"vat_minor" bigint NOT NULL,
	"total_minor" bigint NOT NULL,
	"credited_invoice_id" uuid,
	"cost_centre_id" uuid,
	"status" text DEFAULT 'issued' NOT NULL,
	"zatca_status" "zatca_status" DEFAULT 'queued' NOT NULL,
	"zatca_uuid" uuid DEFAULT gen_random_uuid() NOT NULL,
	"zatca_icv" bigint,
	"zatca_pih" text,
	"zatca_hash" text,
	"zatca_qr" text,
	"pdf_file_id" uuid,
	"xml_file_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoices_code_key" UNIQUE("code"),
	CONSTRAINT "invoices_check" CHECK (total_minor = (subtotal_minor + vat_minor)),
	CONSTRAINT "invoices_check1" CHECK ((kind <> 'credit_note'::invoice_kind) OR (credited_invoice_id IS NOT NULL)),
	CONSTRAINT "invoices_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'issued'::text, 'paid'::text, 'partially_paid'::text, 'overdue'::text, 'void'::text]))
);
--> statement-breakpoint
ALTER TABLE "invoices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "order_status_history" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "order_status_history_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"order_id" uuid NOT NULL,
	"from_status" "order_status",
	"to_status" "order_status" NOT NULL,
	"actor_user_id" uuid,
	"note" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "order_status_history" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform_staff" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"role_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "platform_staff" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"type" "tenant_type" NOT NULL,
	"name" text NOT NULL,
	"legal_name" text,
	"cr_number" text,
	"cr_verified_at" timestamp with time zone,
	"vat_number" text,
	"national_address" text,
	"national_address_code" text,
	"city_id" uuid,
	"status" "tenant_status" DEFAULT 'pending' NOT NULL,
	"fee_model" "fee_model",
	"plan_id" uuid,
	"iban_enc" "bytea",
	"iban_last4" text,
	"logo_file_id" uuid,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tenants_code_key" UNIQUE("code"),
	CONSTRAINT "tenants_code_prefix" CHECK (((type = 'company'::tenant_type) AND (code ~~ 'CO%'::text)) OR ((type = 'provider'::tenant_type) AND (code ~~ 'PV%'::text))),
	CONSTRAINT "tenants_fee_model_provider" CHECK ((type = 'provider'::tenant_type) OR (fee_model IS NULL))
);
--> statement-breakpoint
ALTER TABLE "tenants" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scope" "role_scope" NOT NULL,
	"tenant_id" uuid,
	"key" text NOT NULL,
	"name_ar" text NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"mfa_required" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_check" CHECK (((scope = 'platform'::role_scope) AND (tenant_id IS NULL)) OR (scope = 'tenant'::role_scope))
);
--> statement-breakpoint
ALTER TABLE "roles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "branches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"city_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "branches_tenant_id_name_key" UNIQUE("tenant_id","name")
);
--> statement-breakpoint
ALTER TABLE "branches" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"device_id" uuid,
	"active_tenant_id" uuid,
	"refresh_token_hash" text NOT NULL,
	"ip" "inet",
	"user_agent" text,
	"city_guess" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"impersonation_session_id" uuid
);
--> statement-breakpoint
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "otp_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone" text NOT NULL,
	"purpose" "otp_purpose" NOT NULL,
	"user_id" uuid,
	"ref_type" text,
	"ref_id" uuid,
	"gateway_ref" text,
	"code_hash" text,
	"attempts" smallint DEFAULT 0 NOT NULL,
	"max_attempts" smallint DEFAULT 5 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "password_resets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"requested_ip" "inet",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "password_resets_token_hash_key" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"branch_id" uuid,
	"title" text,
	"status" text DEFAULT 'active' NOT NULL,
	"invited_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memberships_tenant_id_user_id_key" UNIQUE("tenant_id","user_id"),
	CONSTRAINT "memberships_status_check" CHECK (status = ANY (ARRAY['invited'::text, 'active'::text, 'suspended'::text, 'removed'::text]))
);
--> statement-breakpoint
ALTER TABLE "memberships" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "api_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"prefix" text NOT NULL,
	"key_hash" text NOT NULL,
	"last4" text NOT NULL,
	"scopes" text[] DEFAULT '{""}' NOT NULL,
	"expires_at" timestamp with time zone,
	"grace_until" timestamp with time zone,
	"rotated_from" uuid,
	"revoked_at" timestamp with time zone,
	"last_used_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "api_keys_key_hash_key" UNIQUE("key_hash")
);
--> statement-breakpoint
ALTER TABLE "api_keys" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid,
	"owner_user_id" uuid,
	"bucket" text NOT NULL,
	"object_key" text NOT NULL,
	"kind" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" bigint,
	"sha256" text,
	"width" integer,
	"height" integer,
	"status" "file_status" DEFAULT 'pending' NOT NULL,
	"variants" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"taken_at" timestamp with time zone,
	"lat" double precision,
	"lng" double precision,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "files_bucket_object_key_key" UNIQUE("bucket","object_key"),
	CONSTRAINT "files_bucket_check" CHECK (bucket = ANY (ARRAY['caraj-private'::text, 'caraj-public'::text, 'caraj-documents'::text]))
);
--> statement-breakpoint
ALTER TABLE "files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "storage_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"location_id" uuid,
	"body_type" "body_type" NOT NULL,
	"price_day_minor" bigint NOT NULL,
	"price_month_minor" bigint NOT NULL,
	"vat_inclusive" boolean DEFAULT false NOT NULL,
	CONSTRAINT "storage_rates_tenant_id_location_id_body_type_key" UNIQUE("tenant_id","location_id","body_type")
);
--> statement-breakpoint
ALTER TABLE "storage_rates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "storage_packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"features" text[] DEFAULT '{""}' NOT NULL,
	"price_day_minor" bigint,
	"price_month_minor" bigint NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "storage_packages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "order_offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"provider_tenant_id" uuid NOT NULL,
	"price_minor" bigint NOT NULL,
	"eta_minutes" integer,
	"status" text DEFAULT 'offered' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"responded_at" timestamp with time zone,
	"responded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "order_offers_status_check" CHECK (status = ANY (ARRAY['offered'::text, 'accepted'::text, 'declined'::text, 'expired'::text, 'withdrawn'::text]))
);
--> statement-breakpoint
ALTER TABLE "order_offers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "cities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text,
	"region_ar" text NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cities_name_ar_key" UNIQUE("name_ar")
);
--> statement-breakpoint
ALTER TABLE "cities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"name_ar" text NOT NULL,
	"list_price_minor" bigint,
	"per_order_fee_minor" bigint,
	"billing_period" text DEFAULT 'monthly' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plans_key_key" UNIQUE("key"),
	CONSTRAINT "plans_billing_period_check" CHECK (billing_period = ANY (ARRAY['monthly'::text, 'contract'::text]))
);
--> statement-breakpoint
ALTER TABLE "plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "permissions" (
	"key" text PRIMARY KEY NOT NULL,
	"name_ar" text NOT NULL,
	"scope" "role_scope" DEFAULT 'tenant' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "permissions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "legal_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"version" text NOT NULL,
	"effective_from" date NOT NULL,
	"body_md" text NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "legal_documents_kind_version_key" UNIQUE("kind","version"),
	CONSTRAINT "legal_documents_kind_check" CHECK (kind = ANY (ARRAY['terms'::text, 'privacy'::text, 'refunds'::text, 'auction_terms'::text, 'provider_agreement'::text, 'driver_terms'::text]))
);
--> statement-breakpoint
ALTER TABLE "legal_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notification_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event" text NOT NULL,
	"channel" "channel" NOT NULL,
	"locale" text DEFAULT 'ar' NOT NULL,
	"subject" text,
	"body" text NOT NULL,
	"email_component" text,
	"mandatory" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_templates_event_channel_locale_key" UNIQUE("event","channel","locale")
);
--> statement-breakpoint
ALTER TABLE "notification_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requested_by" uuid,
	"client_tenant_id" uuid,
	"provider_tenant_id" uuid NOT NULL,
	"service" "service_kind" NOT NULL,
	"input" jsonb NOT NULL,
	"price_minor" bigint NOT NULL,
	"vat_minor" bigint NOT NULL,
	"eta_minutes" integer,
	"distance_m" integer,
	"valid_until" timestamp with time zone NOT NULL,
	"order_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quotes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"service" "service_kind" NOT NULL,
	"source" "order_source" DEFAULT 'web' NOT NULL,
	"customer_kind" "customer_kind" NOT NULL,
	"client_tenant_id" uuid,
	"customer_user_id" uuid,
	"provider_customer_id" uuid,
	"provider_tenant_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"created_by_provider" boolean DEFAULT false NOT NULL,
	"customer_confirmation" "customer_confirmation" DEFAULT 'not_required' NOT NULL,
	"approval_status" "approval_status" DEFAULT 'not_required' NOT NULL,
	"cost_centre_id" uuid,
	"bulk_batch_id" uuid,
	"status" "order_status" DEFAULT 'draft' NOT NULL,
	"payment_mode" "payment_mode" DEFAULT 'escrow' NOT NULL,
	"currency" char(3) DEFAULT 'SAR' NOT NULL,
	"price_minor" bigint DEFAULT 0 NOT NULL,
	"addons_minor" bigint DEFAULT 0 NOT NULL,
	"discount_minor" bigint DEFAULT 0 NOT NULL,
	"vat_minor" bigint DEFAULT 0 NOT NULL,
	"total_minor" bigint DEFAULT 0 NOT NULL,
	"platform_fee_minor" bigint DEFAULT 0 NOT NULL,
	"platform_fee_vat_minor" bigint DEFAULT 0 NOT NULL,
	"price_override_reason" text,
	"customer_name_snapshot" text,
	"customer_phone_masked" text,
	"cancel_reason" text,
	"cancel_fee_minor" bigint,
	"cancelled_at" timestamp with time zone,
	"scheduled_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_code_key" UNIQUE("code"),
	CONSTRAINT "orders_check" CHECK (total_minor = (((price_minor + addons_minor) - discount_minor) + vat_minor)),
	CONSTRAINT "orders_check1" CHECK (((customer_kind = 'company'::customer_kind) AND (client_tenant_id IS NOT NULL)) OR ((customer_kind = 'individual'::customer_kind) AND (customer_user_id IS NOT NULL)) OR ((customer_kind = 'external'::customer_kind) AND (provider_customer_id IS NOT NULL))),
	CONSTRAINT "orders_check2" CHECK (((service = 'transport'::service_kind) AND (code ~~ 'TR%'::text)) OR ((service = 'storage'::service_kind) AND (code ~~ 'ST%'::text)) OR ((service = 'auction'::service_kind) AND (code ~~ 'AU%'::text)) OR ((service = 'ownership'::service_kind) AND (code ~~ 'OT%'::text)) OR ((service = 'assessment'::service_kind) AND (code ~~ 'TR%'::text)))
);
--> statement-breakpoint
ALTER TABLE "orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "trucks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"plate_letters" text NOT NULL,
	"plate_digits" text NOT NULL,
	"kind" text NOT NULL,
	"capacity" smallint DEFAULT 1 NOT NULL,
	"suits" "body_type"[] DEFAULT '{""}' NOT NULL,
	"branch_id" uuid,
	"status" text DEFAULT 'available' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trucks_tenant_id_plate_letters_plate_digits_key" UNIQUE("tenant_id","plate_letters","plate_digits"),
	CONSTRAINT "trucks_kind_check" CHECK (kind = ANY (ARRAY['flatbed'::text, 'hydraulic_flatbed'::text, 'enclosed_flatbed'::text, 'carrier_8'::text])),
	CONSTRAINT "trucks_status_check" CHECK (status = ANY (ARRAY['available'::text, 'on_task'::text, 'maintenance'::text, 'inactive'::text]))
);
--> statement-breakpoint
ALTER TABLE "trucks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "transport_orders" (
	"order_id" uuid PRIMARY KEY NOT NULL,
	"vehicle_condition" text DEFAULT 'runs' NOT NULL,
	"truck_kind" text,
	"window_start" timestamp with time zone,
	"window_end" timestamp with time zone,
	"is_assessment_trip" boolean DEFAULT false NOT NULL,
	"insurance_addon" boolean DEFAULT false NOT NULL,
	"notes" text,
	CONSTRAINT "transport_orders_truck_kind_check" CHECK (truck_kind = ANY (ARRAY['flatbed'::text, 'hydraulic_flatbed'::text, 'enclosed_flatbed'::text, 'carrier_8'::text])),
	CONSTRAINT "transport_orders_vehicle_condition_check" CHECK (vehicle_condition = ANY (ARRAY['runs'::text, 'not_running'::text]))
);
--> statement-breakpoint
ALTER TABLE "transport_orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "transport_stops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"seq" smallint NOT NULL,
	"role" text NOT NULL,
	"kind" text NOT NULL,
	"location_id" uuid,
	"address" text,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"contact_name" text,
	"contact_phone" text,
	"otp_required" boolean DEFAULT false NOT NULL,
	"arrived_at" timestamp with time zone,
	"departed_at" timestamp with time zone,
	CONSTRAINT "transport_stops_order_id_seq_key" UNIQUE("order_id","seq"),
	CONSTRAINT "transport_stops_kind_check" CHECK (kind = ANY (ARRAY['warehouse'::text, 'assessment_centre'::text, 'workshop'::text, 'other'::text, 'map'::text, 'address'::text])),
	CONSTRAINT "transport_stops_role_check" CHECK (role = ANY (ARRAY['pickup'::text, 'stop'::text, 'final'::text]))
);
--> statement-breakpoint
ALTER TABLE "transport_stops" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "transport_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"driver_user_id" uuid NOT NULL,
	"truck_id" uuid,
	"assigned_by" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"released_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "transport_assignments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "assessment_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"zone" text,
	"part" text NOT NULL,
	"action" text NOT NULL,
	"parts_minor" bigint DEFAULT 0 NOT NULL,
	"labour_minor" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "assessment_lines_action_check" CHECK (action = ANY (ARRAY['repair'::text, 'replace'::text, 'paint'::text, 'inspect'::text]))
);
--> statement-breakpoint
ALTER TABLE "assessment_lines" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "storage_orders" (
	"order_id" uuid PRIMARY KEY NOT NULL,
	"warehouse_location_id" uuid NOT NULL,
	"package_id" uuid,
	"unit" text NOT NULL,
	"qty" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"auto_renew" boolean DEFAULT false NOT NULL,
	"renew_payment_method_id" uuid,
	"bay_id" uuid,
	"pickup_needed" boolean DEFAULT false NOT NULL,
	"linked_transport_order_id" uuid,
	CONSTRAINT "storage_orders_qty_check" CHECK (qty > 0),
	CONSTRAINT "storage_orders_unit_check" CHECK (unit = ANY (ARRAY['day'::text, 'month'::text]))
);
--> statement-breakpoint
ALTER TABLE "storage_orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "auction_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"title" text NOT NULL,
	"format" text DEFAULT 'timed_staggered' NOT NULL,
	"visibility" text DEFAULT 'both' NOT NULL,
	"inspection_required" boolean DEFAULT true NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"close_interval_sec" integer DEFAULT 60 NOT NULL,
	"anti_snipe_sec" integer DEFAULT 120 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"suspended_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auction_events_check" CHECK (ends_at > starts_at),
	CONSTRAINT "auction_events_format_check" CHECK (format = ANY (ARRAY['timed_staggered'::text, 'live_hybrid'::text])),
	CONSTRAINT "auction_events_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'scheduled'::text, 'live'::text, 'paused'::text, 'closed'::text, 'suspended'::text, 'cancelled'::text])),
	CONSTRAINT "auction_events_visibility_check" CHECK (visibility = ANY (ARRAY['individuals'::text, 'companies'::text, 'both'::text]))
);
--> statement-breakpoint
ALTER TABLE "auction_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "auction_settings" (
	"tenant_id" uuid PRIMARY KEY NOT NULL,
	"buyer_commission_bp" integer DEFAULT 250 NOT NULL,
	"seller_commission_bp" integer DEFAULT 250 NOT NULL,
	"deposit_individual_minor" bigint DEFAULT 500000 NOT NULL,
	"deposit_cap_multiplier" integer DEFAULT 50 NOT NULL,
	"payment_window_hours" integer DEFAULT 48 NOT NULL,
	"seller_decision_hours" integer DEFAULT 24 NOT NULL,
	"anti_snipe_sec" integer DEFAULT 120 NOT NULL,
	"close_interval_sec" integer DEFAULT 60 NOT NULL,
	"admin_fee_minor" bigint DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "auction_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "intake_inspections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"vin_matched" boolean NOT NULL,
	"plate_matched" boolean NOT NULL,
	"odometer_km" integer,
	"fuel_level" smallint,
	"checklist" jsonb NOT NULL,
	"bay_id" uuid NOT NULL,
	"inspected_by" uuid NOT NULL,
	"inspected_at" timestamp with time zone DEFAULT now() NOT NULL,
	"customer_ack" boolean DEFAULT false NOT NULL,
	CONSTRAINT "intake_inspections_order_id_key" UNIQUE("order_id"),
	CONSTRAINT "intake_inspections_fuel_level_check" CHECK ((fuel_level >= 0) AND (fuel_level <= 100))
);
--> statement-breakpoint
ALTER TABLE "intake_inspections" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "exit_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"type" text NOT NULL,
	"reason" text NOT NULL,
	"linked_order_id" uuid,
	"recipient_name" text,
	"recipient_phone" text,
	"scheduled_at" timestamp with time zone,
	"status" text DEFAULT 'requested' NOT NULL,
	"amount_due_minor" bigint DEFAULT 0 NOT NULL,
	"handover_id" uuid,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exit_requests_reason_check" CHECK (reason = ANY (ARRAY['assessment'::text, 'auction_sale'::text, 'owner_request'::text, 'package_end'::text, 'trip'::text, 'maintenance'::text])),
	CONSTRAINT "exit_requests_status_check" CHECK (status = ANY (ARRAY['requested'::text, 'prepared'::text, 'handed_over'::text, 'exited'::text, 'returned'::text, 'cancelled'::text])),
	CONSTRAINT "exit_requests_type_check" CHECK (type = ANY (ARRAY['temporary'::text, 'permanent'::text]))
);
--> statement-breakpoint
ALTER TABLE "exit_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "bid_retractions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bid_id" bigint NOT NULL,
	"by_user_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bid_retractions_bid_id_key" UNIQUE("bid_id")
);
--> statement-breakpoint
ALTER TABLE "bid_retractions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "bid_flags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"bidder_ids" uuid[] NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bid_flags_kind_check" CHECK (kind = ANY (ARRAY['shared_device'::text, 'shared_ip'::text, 'cap_reached'::text, 'velocity'::text])),
	CONSTRAINT "bid_flags_status_check" CHECK (status = ANY (ARRAY['open'::text, 'dismissed'::text, 'actioned'::text]))
);
--> statement-breakpoint
ALTER TABLE "bid_flags" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('AU'::text) NOT NULL,
	"tenant_id" uuid NOT NULL,
	"event_id" uuid,
	"lot_no" integer,
	"listing_request_id" uuid,
	"vehicle_id" uuid NOT NULL,
	"source" text NOT NULL,
	"seller_user_id" uuid,
	"seller_tenant_id" uuid,
	"start_minor" bigint NOT NULL,
	"reserve_minor" bigint,
	"increment_minor" bigint DEFAULT 50000 NOT NULL,
	"location_kind" text NOT NULL,
	"location_id" uuid NOT NULL,
	"bay_id" uuid,
	"viewing_hours" text,
	"inspection" jsonb,
	"closes_at" timestamp with time zone,
	"current_bid_minor" bigint,
	"bid_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listings_code_key" UNIQUE("code"),
	CONSTRAINT "listings_event_id_lot_no_key" UNIQUE("event_id","lot_no"),
	CONSTRAINT "listings_location_kind_check" CHECK (location_kind = ANY (ARRAY['yard'::text, 'caraj_warehouse'::text])),
	CONSTRAINT "listings_source_check" CHECK (source = ANY (ARRAY['individual_app'::text, 'company_consignment'::text, 'provider_stock'::text])),
	CONSTRAINT "listings_status_check" CHECK (status = ANY (ARRAY['requested'::text, 'inspection_booked'::text, 'inspected'::text, 'ready'::text, 'published'::text, 'live'::text, 'sold'::text, 'below_reserve'::text, 'seller_accepted'::text, 'relisted'::text, 'withdrawn'::text, 'closed'::text]))
);
--> statement-breakpoint
ALTER TABLE "listings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "bidder_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"bidder_tenant_id" uuid,
	"kyc" text NOT NULL,
	"kyc_verified_at" timestamp with time zone,
	"status" text DEFAULT 'pending' NOT NULL,
	"blocked_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bidder_profiles_check" CHECK (num_nonnulls(user_id, bidder_tenant_id) = 1),
	CONSTRAINT "bidder_profiles_kyc_check" CHECK (kyc = ANY (ARRAY['nafath'::text, 'wathq'::text])),
	CONSTRAINT "bidder_profiles_status_check" CHECK (status = ANY (ARRAY['pending'::text, 'active'::text, 'unpaid'::text, 'blocked'::text]))
);
--> statement-breakpoint
ALTER TABLE "bidder_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ownership_doc_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"type" text NOT NULL,
	"fee_minor" bigint NOT NULL,
	"sla_hours" integer NOT NULL,
	"documents" jsonb NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "ownership_doc_templates_tenant_id_type_key" UNIQUE("tenant_id","type"),
	CONSTRAINT "ownership_doc_templates_type_check" CHECK (type = ANY (ARRAY['individual_to_individual'::text, 'company_to_individual'::text, 'post_auction'::text, 'mortgaged'::text]))
);
--> statement-breakpoint
ALTER TABLE "ownership_doc_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ownership_transfers" (
	"order_id" uuid PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"seller_user_id" uuid,
	"seller_tenant_id" uuid,
	"seller_name" text,
	"buyer_user_id" uuid,
	"buyer_tenant_id" uuid,
	"buyer_name" text,
	"contract_price_minor" bigint,
	"sale_id" uuid,
	"attend_mode" text DEFAULT 'office' NOT NULL,
	"status" text DEFAULT 'documents' NOT NULL,
	"authority_ref" text,
	"transferred_at" timestamp with time zone,
	CONSTRAINT "ownership_transfers_attend_mode_check" CHECK (attend_mode = ANY (ARRAY['office'::text, 'on_behalf'::text, 'both_parties'::text])),
	CONSTRAINT "ownership_transfers_status_check" CHECK (status = ANY (ARRAY['documents'::text, 'verifying'::text, 'submitted'::text, 'transferred'::text, 'rejected'::text, 'cancelled'::text])),
	CONSTRAINT "ownership_transfers_type_check" CHECK (type = ANY (ARRAY['individual_to_individual'::text, 'company_to_individual'::text, 'post_auction'::text, 'mortgaged'::text]))
);
--> statement-breakpoint
ALTER TABLE "ownership_transfers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "payment_methods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"tenant_id" uuid,
	"method" "pay_method" NOT NULL,
	"gateway_token" text NOT NULL,
	"brand" text,
	"last4" text,
	"exp_month" smallint,
	"exp_year" smallint,
	"label" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "payment_methods_check" CHECK (num_nonnulls(user_id, tenant_id) = 1),
	CONSTRAINT "payment_methods_method_check" CHECK (method = ANY (ARRAY['mada'::pay_method, 'apple_pay'::pay_method, 'stc_pay'::pay_method, 'card'::pay_method]))
);
--> statement-breakpoint
ALTER TABLE "payment_methods" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid,
	"purpose" text DEFAULT 'order' NOT NULL,
	"payer_user_id" uuid,
	"payer_tenant_id" uuid,
	"method" "pay_method" NOT NULL,
	"payment_method_id" uuid,
	"amount_minor" bigint NOT NULL,
	"wallet_part_minor" bigint DEFAULT 0 NOT NULL,
	"gateway_ref" text,
	"status" "payment_status" DEFAULT 'initiated' NOT NULL,
	"failure_reason" text,
	"captured_at" timestamp with time zone,
	"idempotency_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_gateway_ref_key" UNIQUE("gateway_ref"),
	CONSTRAINT "payments_idempotency_key_key" UNIQUE("idempotency_key"),
	CONSTRAINT "payments_amount_minor_check" CHECK (amount_minor > 0),
	CONSTRAINT "payments_purpose_check" CHECK (purpose = ANY (ARRAY['order'::text, 'storage_renewal'::text, 'auction_deposit'::text, 'auction_balance'::text, 'addon'::text, 'plan'::text, 'invoice'::text]))
);
--> statement-breakpoint
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"label" text NOT NULL,
	"text" text NOT NULL,
	"national_address_code" text,
	"national_address_verified_at" timestamp with time zone,
	"lat" double precision,
	"lng" double precision,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "addresses" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ownership_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"doc_key" text NOT NULL,
	"file_id" uuid,
	"status" text DEFAULT 'missing' NOT NULL,
	"note" text,
	CONSTRAINT "ownership_documents_order_id_doc_key_key" UNIQUE("order_id","doc_key"),
	CONSTRAINT "ownership_documents_status_check" CHECK (status = ANY (ARRAY['missing'::text, 'uploaded'::text, 'verified'::text, 'rejected'::text]))
);
--> statement-breakpoint
ALTER TABLE "ownership_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('CL'::text) NOT NULL,
	"order_id" uuid NOT NULL,
	"claimant_user_id" uuid,
	"claimant_tenant_id" uuid,
	"provider_tenant_id" uuid NOT NULL,
	"type" text NOT NULL,
	"description" text NOT NULL,
	"zones" text[] DEFAULT '{""}' NOT NULL,
	"requested_minor" bigint NOT NULL,
	"hold_transaction_id" uuid,
	"status" "claim_status" DEFAULT 'new' NOT NULL,
	"provider_response" text,
	"provider_responded_at" timestamp with time zone,
	"deadline_at" timestamp with time zone NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "claims_code_key" UNIQUE("code"),
	CONSTRAINT "claims_check" CHECK (num_nonnulls(claimant_user_id, claimant_tenant_id) >= 1),
	CONSTRAINT "claims_provider_response_check" CHECK (provider_response = ANY (ARRAY['accept_full'::text, 'offer_split'::text, 'reject'::text])),
	CONSTRAINT "claims_type_check" CHECK (type = ANY (ARRAY['damage'::text, 'delay'::text, 'loss'::text, 'other'::text]))
);
--> statement-breakpoint
ALTER TABLE "claims" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "statements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ref" text NOT NULL,
	"tenant_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"opening_minor" bigint NOT NULL,
	"invoices_minor" bigint NOT NULL,
	"credits_minor" bigint NOT NULL,
	"closing_minor" bigint NOT NULL,
	"aging" jsonb NOT NULL,
	"by_cost_centre" jsonb NOT NULL,
	"pdf_file_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "statements_ref_key" UNIQUE("ref"),
	CONSTRAINT "statements_tenant_id_period_start_key" UNIQUE("tenant_id","period_start"),
	CONSTRAINT "statements_check" CHECK (closing_minor = ((opening_minor + invoices_minor) - credits_minor))
);
--> statement-breakpoint
ALTER TABLE "statements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invoice_id" uuid NOT NULL,
	"line_no" smallint NOT NULL,
	"description" text NOT NULL,
	"order_id" uuid,
	"quantity" numeric(12, 3) DEFAULT '1' NOT NULL,
	"unit_price_minor" bigint NOT NULL,
	"discount_minor" bigint DEFAULT 0 NOT NULL,
	"taxable_minor" bigint NOT NULL,
	"vat_rate_bp" integer DEFAULT 1500 NOT NULL,
	"vat_minor" bigint NOT NULL,
	"total_minor" bigint NOT NULL,
	CONSTRAINT "invoice_lines_invoice_id_line_no_key" UNIQUE("invoice_id","line_no"),
	CONSTRAINT "invoice_lines_check" CHECK (total_minor = (taxable_minor + vat_minor))
);
--> statement-breakpoint
ALTER TABLE "invoice_lines" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "auction_platform_rules" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"max_commission_bp" integer DEFAULT 500 NOT NULL,
	"min_deposit_minor" bigint DEFAULT 200000 NOT NULL,
	"max_cap_multiplier" integer DEFAULT 50 NOT NULL,
	"company_bid_approval_minor" bigint DEFAULT 10000000 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auction_platform_rules_id_check" CHECK (id = 1)
);
--> statement-breakpoint
ALTER TABLE "auction_platform_rules" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "settlement_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"settlement_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"order_id" uuid,
	"ref_code" text,
	"amount_minor" bigint NOT NULL,
	CONSTRAINT "settlement_lines_kind_check" CHECK (kind = ANY (ARRAY['order'::text, 'fee'::text, 'claim_hold'::text, 'claim_release'::text, 'claim_deduction'::text, 'refund_charge'::text, 'adjustment'::text]))
);
--> statement-breakpoint
ALTER TABLE "settlement_lines" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid,
	"order_id" uuid,
	"user_id" uuid,
	"amount_minor" bigint NOT NULL,
	"destination" text NOT NULL,
	"reason" text NOT NULL,
	"gateway_ref" text,
	"status" text DEFAULT 'requested' NOT NULL,
	"requested_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "refunds_amount_minor_check" CHECK (amount_minor > 0),
	CONSTRAINT "refunds_destination_check" CHECK (destination = ANY (ARRAY['original_method'::text, 'wallet'::text])),
	CONSTRAINT "refunds_status_check" CHECK (status = ANY (ARRAY['requested'::text, 'processing'::text, 'succeeded'::text, 'failed'::text]))
);
--> statement-breakpoint
ALTER TABLE "refunds" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "settlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('SE'::text) NOT NULL,
	"provider_tenant_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"gross_minor" bigint NOT NULL,
	"fees_minor" bigint NOT NULL,
	"claims_held_minor" bigint NOT NULL,
	"adjustments_minor" bigint DEFAULT 0 NOT NULL,
	"net_minor" bigint NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"gateway_ref" text,
	"iban_last4" text,
	"fee_invoice_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settlements_code_key" UNIQUE("code"),
	CONSTRAINT "settlements_provider_tenant_id_period_start_key" UNIQUE("provider_tenant_id","period_start"),
	CONSTRAINT "settlements_check" CHECK (net_minor = (((gross_minor - fees_minor) - claims_held_minor) + adjustments_minor)),
	CONSTRAINT "settlements_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'approved'::text, 'sent'::text, 'paid'::text, 'failed'::text]))
);
--> statement-breakpoint
ALTER TABLE "settlements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "credit_accounts" (
	"tenant_id" uuid PRIMARY KEY NOT NULL,
	"limit_minor" bigint NOT NULL,
	"terms_days" integer DEFAULT 30 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	CONSTRAINT "credit_accounts_status_check" CHECK (status = ANY (ARRAY['active'::text, 'on_hold'::text, 'closed'::text]))
);
--> statement-breakpoint
ALTER TABLE "credit_accounts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "claim_decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" uuid NOT NULL,
	"level" smallint NOT NULL,
	"decided_by" uuid NOT NULL,
	"outcome" text NOT NULL,
	"amount_minor" bigint DEFAULT 0 NOT NULL,
	"reasoning" text NOT NULL,
	"destination" text,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL,
	"appeal_until" timestamp with time zone,
	"customer_action" text,
	"customer_action_at" timestamp with time zone,
	"appeal_reason" text,
	CONSTRAINT "claim_decisions_claim_id_level_key" UNIQUE("claim_id","level"),
	CONSTRAINT "claim_decisions_customer_action_check" CHECK (customer_action = ANY (ARRAY['accepted'::text, 'appealed'::text, 'auto_accepted'::text])),
	CONSTRAINT "claim_decisions_destination_check" CHECK (destination = ANY (ARRAY['wallet'::text, 'original_method'::text, 'invoice_credit'::text])),
	CONSTRAINT "claim_decisions_level_check" CHECK (level = ANY (ARRAY[1, 2])),
	CONSTRAINT "claim_decisions_outcome_check" CHECK (outcome = ANY (ARRAY['provider_full'::text, 'split'::text, 'reject'::text, 'uphold'::text, 'revise'::text]))
);
--> statement-breakpoint
ALTER TABLE "claim_decisions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('SP'::text) NOT NULL,
	"tenant_id" uuid,
	"requester_user_id" uuid,
	"requester_name" text,
	"requester_contact" text,
	"category" text NOT NULL,
	"subject" text NOT NULL,
	"linked_ref_type" text,
	"linked_ref_id" uuid,
	"linked_ref_code" text,
	"priority" text DEFAULT 'normal' NOT NULL,
	"status" "ticket_status" DEFAULT 'open' NOT NULL,
	"allow_view" boolean DEFAULT false NOT NULL,
	"assignee_id" uuid,
	"sla_due_at" timestamp with time zone,
	"first_response_at" timestamp with time zone,
	"csat" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "tickets_code_key" UNIQUE("code"),
	CONSTRAINT "tickets_category_check" CHECK (category = ANY (ARRAY['order'::text, 'billing'::text, 'auction'::text, 'account'::text, 'technical'::text, 'claim'::text, 'provider_onboarding'::text, 'quote'::text, 'other'::text])),
	CONSTRAINT "tickets_csat_check" CHECK ((csat >= 1) AND (csat <= 5)),
	CONSTRAINT "tickets_priority_check" CHECK (priority = ANY (ARRAY['low'::text, 'normal'::text, 'high'::text, 'urgent'::text]))
);
--> statement-breakpoint
ALTER TABLE "tickets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ticket_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ticket_id" uuid NOT NULL,
	"author_user_id" uuid,
	"author_label" text,
	"body" text NOT NULL,
	"internal" boolean DEFAULT false NOT NULL,
	"attachments" uuid[] DEFAULT '{""}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ticket_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "impersonation_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ref" text NOT NULL,
	"admin_user_id" uuid NOT NULL,
	"tenant_id" uuid,
	"target_user_id" uuid,
	"ticket_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"scope" text DEFAULT 'read' NOT NULL,
	"approved_by" uuid,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "impersonation_sessions_ref_key" UNIQUE("ref"),
	CONSTRAINT "impersonation_sessions_check" CHECK (expires_at <= (started_at + '00:30:00'::interval)),
	CONSTRAINT "impersonation_sessions_check1" CHECK ((scope = 'read'::text) OR ((approved_by IS NOT NULL) AND (approved_by <> admin_user_id))),
	CONSTRAINT "impersonation_sessions_check2" CHECK (num_nonnulls(tenant_id, target_user_id) >= 1),
	CONSTRAINT "impersonation_sessions_scope_check" CHECK (scope = ANY (ARRAY['read'::text, 'limited_edit'::text]))
);
--> statement-breakpoint
ALTER TABLE "impersonation_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"tenant_id" uuid,
	"event" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"link" text,
	"ref_code" text,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "claim_evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" uuid NOT NULL,
	"by_party" text NOT NULL,
	"photo_id" uuid,
	"file_id" uuid,
	"angle" "photo_angle",
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "claim_evidence_by_party_check" CHECK (by_party = ANY (ARRAY['claimant'::text, 'provider'::text, 'platform'::text]))
);
--> statement-breakpoint
ALTER TABLE "claim_evidence" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "outbound_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" "channel" NOT NULL,
	"user_id" uuid,
	"tenant_id" uuid,
	"to_address" text NOT NULL,
	"event" text NOT NULL,
	"template_id" uuid,
	"vendor" text NOT NULL,
	"vendor_message_id" text,
	"status" text DEFAULT 'queued' NOT NULL,
	"error" text,
	"gateway_call_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "outbound_messages_channel_check" CHECK (channel = ANY (ARRAY['sms'::channel, 'email'::channel, 'push'::channel])),
	CONSTRAINT "outbound_messages_status_check" CHECK (status = ANY (ARRAY['queued'::text, 'sent'::text, 'delivered'::text, 'bounced'::text, 'complained'::text, 'failed'::text]))
);
--> statement-breakpoint
CREATE TABLE "idempotency_keys" (
	"key" text PRIMARY KEY NOT NULL,
	"scope" text NOT NULL,
	"response" jsonb,
	"status_code" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone DEFAULT (now() + '24:00:00'::interval) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gateway_call_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"route" text NOT NULL,
	"connector_key" text NOT NULL,
	"tenant_id" uuid,
	"status_code" integer,
	"ok" boolean NOT NULL,
	"duration_ms" integer,
	"attempt" smallint DEFAULT 1 NOT NULL,
	"request_redacted" jsonb,
	"response_redacted" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "outbox_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "outbox_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"topic" text NOT NULL,
	"aggregate_type" text NOT NULL,
	"aggregate_id" uuid NOT NULL,
	"tenant_ids" uuid[] DEFAULT '{""}' NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"attempts" smallint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "module_activation_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"module" "module_key" NOT NULL,
	"items" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"submitted_at" timestamp with time zone,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"review_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "module_activation_requests_module_check" CHECK (module = ANY (ARRAY['auction'::module_key, 'ownership'::module_key])),
	CONSTRAINT "module_activation_requests_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'submitted'::text, 'changes_requested'::text, 'approved'::text, 'rejected'::text]))
);
--> statement-breakpoint
ALTER TABLE "module_activation_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "provider_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"modules" "module_key"[] NOT NULL,
	"fee_model" "fee_model" NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"submitted_at" timestamp with time zone,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"decision_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_applications_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'submitted'::text, 'in_review'::text, 'changes_requested'::text, 'approved'::text, 'rejected'::text]))
);
--> statement-breakpoint
ALTER TABLE "provider_applications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "provider_customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"ref" text NOT NULL,
	"kind" text NOT NULL,
	"linked_tenant_id" uuid,
	"linked_user_id" uuid,
	"name" text NOT NULL,
	"cr_number" text,
	"cr_verified_at" timestamp with time zone,
	"vat_number" text,
	"national_id_enc" "bytea",
	"national_id_last4" text,
	"contact_name" text,
	"phone" text,
	"phone_verified_at" timestamp with time zone,
	"email" "citext",
	"invite_status" text DEFAULT 'none' NOT NULL,
	"invited_at" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_customers_tenant_id_ref_key" UNIQUE("tenant_id","ref"),
	CONSTRAINT "provider_customers_invite_status_check" CHECK (invite_status = ANY (ARRAY['none'::text, 'sent'::text, 'joined'::text])),
	CONSTRAINT "provider_customers_kind_check" CHECK (kind = ANY (ARRAY['registered_company'::text, 'external_company'::text, 'individual'::text, 'app_individual'::text]))
);
--> statement-breakpoint
ALTER TABLE "provider_customers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "cost_centres" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"branch_id" uuid,
	"name" text NOT NULL,
	"budget_minor" bigint,
	"period" text DEFAULT 'monthly' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cost_centres_tenant_id_name_key" UNIQUE("tenant_id","name")
);
--> statement-breakpoint
ALTER TABLE "cost_centres" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "quote_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('QT'::text) NOT NULL,
	"audience" text NOT NULL,
	"contact_name" text NOT NULL,
	"org_name" text,
	"cr_number" text,
	"phone" text NOT NULL,
	"email" "citext",
	"services" "service_kind"[] DEFAULT '{""}' NOT NULL,
	"plan_interest" text,
	"volume" text,
	"cities" text,
	"notes" text,
	"status" text DEFAULT 'new' NOT NULL,
	"owner_user_id" uuid,
	"ticket_id" uuid,
	"quote_file_id" uuid,
	"quoted_at" timestamp with time zone,
	"valid_until" date,
	"won_tenant_id" uuid,
	"consent_privacy" boolean DEFAULT true NOT NULL,
	"source_ip" "inet",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quote_requests_code_key" UNIQUE("code"),
	CONSTRAINT "quote_requests_audience_check" CHECK (audience = ANY (ARRAY['provider'::text, 'company'::text, 'individual'::text])),
	CONSTRAINT "quote_requests_status_check" CHECK (status = ANY (ARRAY['new'::text, 'contacted'::text, 'quoted'::text, 'won'::text, 'lost'::text]))
);
--> statement-breakpoint
ALTER TABLE "quote_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "addons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"name_ar" text NOT NULL,
	"price_minor" bigint NOT NULL,
	"period" text NOT NULL,
	"plans" text[] DEFAULT '{""}' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "addons_key_key" UNIQUE("key"),
	CONSTRAINT "addons_period_check" CHECK (period = ANY (ARRAY['monthly'::text, 'one_off'::text]))
);
--> statement-breakpoint
ALTER TABLE "addons" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "location_type" NOT NULL,
	"name" text NOT NULL,
	"owner_tenant_id" uuid,
	"city_id" uuid NOT NULL,
	"district" text,
	"address" text,
	"national_address_code" text,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"osm_ref" text,
	"hours" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"capacity" integer,
	"visible_in_order_form" boolean DEFAULT true NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "locations_status_check" CHECK (status = ANY (ARRAY['pending'::text, 'active'::text, 'inactive'::text]))
);
--> statement-breakpoint
ALTER TABLE "locations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "approval_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"subject" text NOT NULL,
	"service" "service_kind",
	"min_amount_minor" bigint DEFAULT 0 NOT NULL,
	"steps" jsonb NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "approval_rules_subject_check" CHECK (subject = ANY (ARRAY['order'::text, 'bulk'::text, 'auction_bid'::text, 'auction_consignment'::text, 'provider_order'::text]))
);
--> statement-breakpoint
ALTER TABLE "approval_rules" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "approval_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"rule_id" uuid,
	"subject" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_code" text,
	"amount_minor" bigint,
	"status" "approval_status" DEFAULT 'pending' NOT NULL,
	"requested_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "approval_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tracking_points" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tracking_points_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"order_id" uuid NOT NULL,
	"driver_user_id" uuid NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"speed_kmh" real,
	"heading" real,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tracking_points" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "handovers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"stop_id" uuid,
	"kind" text NOT NULL,
	"otp_challenge_id" uuid,
	"recipient_name" text NOT NULL,
	"recipient_phone" text,
	"signature_file_id" uuid,
	"confirmed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"driver_user_id" uuid,
	CONSTRAINT "handovers_kind_check" CHECK (kind = ANY (ARRAY['pickup'::text, 'delivery'::text, 'exit'::text, 'auction_delivery'::text]))
);
--> statement-breakpoint
ALTER TABLE "handovers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "handover_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT app.next_code('HC'::text) NOT NULL,
	"handover_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"pdf_file_id" uuid,
	"verify_token" text DEFAULT encode(gen_random_bytes(12), 'hex'::text) NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "handover_certificates_code_key" UNIQUE("code"),
	CONSTRAINT "handover_certificates_handover_id_key" UNIQUE("handover_id"),
	CONSTRAINT "handover_certificates_verify_token_key" UNIQUE("verify_token")
);
--> statement-breakpoint
ALTER TABLE "handover_certificates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "storage_renewals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"amount_minor" bigint NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"attempts" smallint DEFAULT 0 NOT NULL,
	"last_error" text,
	"grace_until" date,
	"daily_rate_minor" bigint,
	"payment_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "storage_renewals_order_id_period_start_key" UNIQUE("order_id","period_start"),
	CONSTRAINT "storage_renewals_status_check" CHECK (status = ANY (ARRAY['scheduled'::text, 'paid'::text, 'failed'::text, 'grace'::text, 'daily_rate'::text, 'collections'::text, 'cancelled'::text]))
);
--> statement-breakpoint
ALTER TABLE "storage_renewals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "bids" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "bids_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"listing_id" uuid NOT NULL,
	"bidder_id" uuid NOT NULL,
	"placed_by" uuid NOT NULL,
	"amount_minor" bigint NOT NULL,
	"needs_approval" boolean DEFAULT false NOT NULL,
	"approval_request_id" uuid,
	"counted" boolean DEFAULT true NOT NULL,
	"ip" "inet",
	"device_hash" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"retracted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "bids" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "audit_events" (
	"seq" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_events_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"ref" text DEFAULT ((((('AUD-'::text || to_char((now() AT TIME ZONE 'Asia/Riyadh'::text), 'YY'::text)) || '-'::text) || lpad(((floor((random() * ('1000000'::numeric)::double precision)))::integer)::text, 6, '0'::text)) || '-'::text) || substr((gen_random_uuid())::text, 1, 4)) NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_type" text NOT NULL,
	"actor_user_id" uuid,
	"actor_label" text,
	"api_key_id" uuid,
	"impersonation_session_id" uuid,
	"tenant_id" uuid,
	"category" text NOT NULL,
	"action" text NOT NULL,
	"object_type" text,
	"object_id" uuid,
	"object_ref" text,
	"result" text NOT NULL,
	"ip" "inet",
	"device" text,
	"reason" text,
	"diff" jsonb,
	"details" text,
	"prev_hash" text,
	"hash" text DEFAULT '' NOT NULL,
	CONSTRAINT "audit_events_ref_key" UNIQUE("ref"),
	CONSTRAINT "audit_events_actor_type_check" CHECK (actor_type = ANY (ARRAY['user'::text, 'admin'::text, 'system'::text, 'api_key'::text, 'anonymous'::text])),
	CONSTRAINT "audit_events_category_check" CHECK (category = ANY (ARRAY['auth'::text, 'finance'::text, 'config'::text, 'entitlement'::text, 'role'::text, 'api'::text, 'impersonation'::text, 'claims'::text, 'orders'::text, 'data_export'::text, 'privacy'::text])),
	CONSTRAINT "audit_events_result_check" CHECK (result = ANY (ARRAY['ok'::text, 'warn'::text, 'denied'::text, 'error'::text, 'info'::text]))
);
--> statement-breakpoint
ALTER TABLE "audit_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ledger_entries" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ledger_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"transaction_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"debit_minor" bigint DEFAULT 0 NOT NULL,
	"credit_minor" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ledger_entries_check" CHECK ((debit_minor = 0) <> (credit_minor = 0)),
	CONSTRAINT "ledger_entries_credit_minor_check" CHECK (credit_minor >= 0),
	CONSTRAINT "ledger_entries_debit_minor_check" CHECK (debit_minor >= 0)
);
--> statement-breakpoint
ALTER TABLE "ledger_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ledger_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"ref_type" text,
	"ref_id" uuid,
	"ref_code" text,
	"memo" text,
	"idempotency_key" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ledger_transactions_idempotency_key_key" UNIQUE("idempotency_key")
);
--> statement-breakpoint
ALTER TABLE "ledger_transactions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "gateway_connectors" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"capability" text NOT NULL,
	"adapter" text NOT NULL,
	"environment" text DEFAULT 'sandbox' NOT NULL,
	"status" text DEFAULT 'disconnected' NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"secret_ref" text,
	"key_suffix" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gateway_connectors_environment_check" CHECK (environment = ANY (ARRAY['mock'::text, 'sandbox'::text, 'production'::text])),
	CONSTRAINT "gateway_connectors_status_check" CHECK (status = ANY (ARRAY['connected'::text, 'degraded'::text, 'disconnected'::text]))
);
--> statement-breakpoint
ALTER TABLE "gateway_connectors" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "gateway_route_policies" (
	"route" text PRIMARY KEY NOT NULL,
	"connector_key" text NOT NULL,
	"rate_limit" text,
	"timeout_ms" integer NOT NULL,
	"retries" smallint DEFAULT 0 NOT NULL,
	"backoff" text,
	"fallback" text,
	"idempotency" text,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gateway_route_policies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "gateway_webhooks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vendor" text NOT NULL,
	"vendor_event_id" text NOT NULL,
	"type" text NOT NULL,
	"signature_ok" boolean NOT NULL,
	"payload" jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"error" text,
	CONSTRAINT "gateway_webhooks_vendor_vendor_event_id_key" UNIQUE("vendor","vendor_event_id")
);
--> statement-breakpoint
ALTER TABLE "gateway_webhooks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "role_permissions" (
	"role_id" uuid NOT NULL,
	"permission_key" text NOT NULL,
	CONSTRAINT "role_permissions_pkey" PRIMARY KEY("role_id","permission_key")
);
--> statement-breakpoint
ALTER TABLE "role_permissions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notification_prefs" (
	"user_id" uuid NOT NULL,
	"event" text NOT NULL,
	"channel" "channel" NOT NULL,
	"enabled" boolean NOT NULL,
	CONSTRAINT "notification_prefs_pkey" PRIMARY KEY("user_id","event","channel")
);
--> statement-breakpoint
ALTER TABLE "notification_prefs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "plan_features" (
	"plan_id" uuid NOT NULL,
	"feature_key" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"limit_value" bigint,
	CONSTRAINT "plan_features_pkey" PRIMARY KEY("plan_id","feature_key")
);
--> statement-breakpoint
ALTER TABLE "plan_features" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "addon_features" (
	"addon_id" uuid NOT NULL,
	"feature_key" text NOT NULL,
	"grant_bool" boolean,
	"increment" bigint,
	CONSTRAINT "addon_features_pkey" PRIMARY KEY("addon_id","feature_key")
);
--> statement-breakpoint
ALTER TABLE "addon_features" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "module_activations" (
	"tenant_id" uuid NOT NULL,
	"module" "module_key" NOT NULL,
	"state" "module_state" DEFAULT 'off' NOT NULL,
	"changed_by" uuid,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "module_activations_pkey" PRIMARY KEY("tenant_id","module")
);
--> statement-breakpoint
ALTER TABLE "module_activations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "usage_counters" (
	"tenant_id" uuid NOT NULL,
	"feature_key" text NOT NULL,
	"period" text DEFAULT 'lifetime' NOT NULL,
	"used" bigint DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usage_counters_pkey" PRIMARY KEY("tenant_id","feature_key","period")
);
--> statement-breakpoint
ALTER TABLE "usage_counters" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "driver_profiles" (
	"user_id" uuid NOT NULL,
	"tenant_id" uuid NOT NULL,
	"licence_number_enc" "bytea",
	"licence_expires_on" date,
	"licence_file_id" uuid,
	"id_file_id" uuid,
	"selfie_file_id" uuid,
	"truck_id" uuid,
	"branch_id" uuid,
	"status" text DEFAULT 'pending_review' NOT NULL,
	"online" boolean DEFAULT false NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "driver_profiles_pkey" PRIMARY KEY("user_id","tenant_id"),
	CONSTRAINT "driver_profiles_status_check" CHECK (status = ANY (ARRAY['invited'::text, 'pending_review'::text, 'active'::text, 'suspended'::text, 'left'::text]))
);
--> statement-breakpoint
ALTER TABLE "driver_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "trims" ADD CONSTRAINT "trims_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "public"."models"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_addons" ADD CONSTRAINT "tenant_addons_activated_by_fkey" FOREIGN KEY ("activated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_addons" ADD CONSTRAINT "tenant_addons_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "public"."addons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_addons" ADD CONSTRAINT "tenant_addons_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_avatar_fk" FOREIGN KEY ("avatar_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devices" ADD CONSTRAINT "devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "models" ADD CONSTRAINT "models_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "public"."legal_documents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_signed_by_fkey" FOREIGN KEY ("signed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_cost_centre_fk" FOREIGN KEY ("cost_centre_id") REFERENCES "public"."cost_centres"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_cover_file_id_fkey" FOREIGN KEY ("cover_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_owner_customer_id_fkey" FOREIGN KEY ("owner_customer_id") REFERENCES "public"."provider_customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_owner_tenant_id_fkey" FOREIGN KEY ("owner_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_trim_id_fkey" FOREIGN KEY ("trim_id") REFERENCES "public"."trims"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_documents" ADD CONSTRAINT "application_documents_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."provider_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_documents" ADD CONSTRAINT "application_documents_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_overrides" ADD CONSTRAINT "tenant_overrides_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_overrides" ADD CONSTRAINT "tenant_overrides_feature_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "public"."features"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_overrides" ADD CONSTRAINT "tenant_overrides_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_events" ADD CONSTRAINT "vehicle_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_events" ADD CONSTRAINT "vehicle_events_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_fees" ADD CONSTRAINT "platform_fees_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_rates" ADD CONSTRAINT "transport_rates_from_city_id_fkey" FOREIGN KEY ("from_city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_rates" ADD CONSTRAINT "transport_rates_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_rates" ADD CONSTRAINT "transport_rates_to_city_id_fkey" FOREIGN KEY ("to_city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_steps" ADD CONSTRAINT "approval_steps_approver_id_fkey" FOREIGN KEY ("approver_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_steps" ADD CONSTRAINT "approval_steps_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "public"."approval_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_rows" ADD CONSTRAINT "bulk_rows_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "public"."bulk_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_rows" ADD CONSTRAINT "bulk_rows_order_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_batches" ADD CONSTRAINT "bulk_batches_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_batches" ADD CONSTRAINT "bulk_batches_source_file_id_fkey" FOREIGN KEY ("source_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bulk_batches" ADD CONSTRAINT "bulk_batches_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "public"."transport_stops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_taken_by_fkey" FOREIGN KEY ("taken_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "damage_marks" ADD CONSTRAINT "damage_marks_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "damage_marks" ADD CONSTRAINT "damage_marks_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "damage_marks" ADD CONSTRAINT "damage_marks_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "damage_marks" ADD CONSTRAINT "damage_marks_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_invites" ADD CONSTRAINT "driver_invites_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_invites" ADD CONSTRAINT "driver_invites_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_invites" ADD CONSTRAINT "driver_invites_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_invites" ADD CONSTRAINT "driver_invites_truck_id_fkey" FOREIGN KEY ("truck_id") REFERENCES "public"."trucks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_invites" ADD CONSTRAINT "driver_invites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bays" ADD CONSTRAINT "bays_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bays" ADD CONSTRAINT "bays_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_jobs" ADD CONSTRAINT "assessment_jobs_assessor_user_id_fkey" FOREIGN KEY ("assessor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_jobs" ADD CONSTRAINT "assessment_jobs_centre_location_id_fkey" FOREIGN KEY ("centre_location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_jobs" ADD CONSTRAINT "assessment_jobs_centre_tenant_id_fkey" FOREIGN KEY ("centre_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_jobs" ADD CONSTRAINT "assessment_jobs_report_file_id_fkey" FOREIGN KEY ("report_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_jobs" ADD CONSTRAINT "assessment_jobs_requested_by_tenant_id_fkey" FOREIGN KEY ("requested_by_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_jobs" ADD CONSTRAINT "assessment_jobs_trip_order_id_fkey" FOREIGN KEY ("trip_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_jobs" ADD CONSTRAINT "assessment_jobs_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_requests" ADD CONSTRAINT "listing_requests_event_fk" FOREIGN KEY ("proposed_event_id") REFERENCES "public"."auction_events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_requests" ADD CONSTRAINT "listing_requests_provider_tenant_id_fkey" FOREIGN KEY ("provider_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_requests" ADD CONSTRAINT "listing_requests_seller_tenant_id_fkey" FOREIGN KEY ("seller_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_requests" ADD CONSTRAINT "listing_requests_seller_user_id_fkey" FOREIGN KEY ("seller_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_requests" ADD CONSTRAINT "listing_requests_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_exit_request_id_fkey" FOREIGN KEY ("exit_request_id") REFERENCES "public"."exit_requests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_ot_fk" FOREIGN KEY ("ownership_transfer_id") REFERENCES "public"."ownership_transfers"("order_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_second_offer_bidder_id_fkey" FOREIGN KEY ("second_offer_bidder_id") REFERENCES "public"."bidder_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_transport_order_id_fkey" FOREIGN KEY ("transport_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_winner_bidder_id_fkey" FOREIGN KEY ("winner_bidder_id") REFERENCES "public"."bidder_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_auction_tenant_id_fkey" FOREIGN KEY ("auction_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_bidder_id_fkey" FOREIGN KEY ("bidder_id") REFERENCES "public"."bidder_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."auction_events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_payment_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_accounts" ADD CONSTRAINT "ledger_accounts_provider_customer_id_fkey" FOREIGN KEY ("provider_customer_id") REFERENCES "public"."provider_customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_accounts" ADD CONSTRAINT "ledger_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_accounts" ADD CONSTRAINT "ledger_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_buyer_customer_id_fkey" FOREIGN KEY ("buyer_customer_id") REFERENCES "public"."provider_customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_buyer_tenant_id_fkey" FOREIGN KEY ("buyer_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_buyer_user_id_fkey" FOREIGN KEY ("buyer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_cost_centre_id_fkey" FOREIGN KEY ("cost_centre_id") REFERENCES "public"."cost_centres"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_credited_invoice_id_fkey" FOREIGN KEY ("credited_invoice_id") REFERENCES "public"."invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_issuer_tenant_id_fkey" FOREIGN KEY ("issuer_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_pdf_file_id_fkey" FOREIGN KEY ("pdf_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_xml_file_id_fkey" FOREIGN KEY ("xml_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_staff" ADD CONSTRAINT "platform_staff_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_staff" ADD CONSTRAINT "platform_staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_logo_fk" FOREIGN KEY ("logo_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roles" ADD CONSTRAINT "roles_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branches" ADD CONSTRAINT "branches_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_active_tenant_id_fkey" FOREIGN KEY ("active_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "public"."devices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_impersonation_fk" FOREIGN KEY ("impersonation_session_id") REFERENCES "public"."impersonation_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "otp_challenges" ADD CONSTRAINT "otp_challenges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_resets" ADD CONSTRAINT "password_resets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_rotated_from_fkey" FOREIGN KEY ("rotated_from") REFERENCES "public"."api_keys"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_rates" ADD CONSTRAINT "storage_rates_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_rates" ADD CONSTRAINT "storage_rates_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_packages" ADD CONSTRAINT "storage_packages_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_offers" ADD CONSTRAINT "order_offers_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_offers" ADD CONSTRAINT "order_offers_provider_tenant_id_fkey" FOREIGN KEY ("provider_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_offers" ADD CONSTRAINT "order_offers_responded_by_fkey" FOREIGN KEY ("responded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_client_tenant_id_fkey" FOREIGN KEY ("client_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_provider_tenant_id_fkey" FOREIGN KEY ("provider_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_bulk_batch_id_fkey" FOREIGN KEY ("bulk_batch_id") REFERENCES "public"."bulk_batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_client_tenant_id_fkey" FOREIGN KEY ("client_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_cost_centre_id_fkey" FOREIGN KEY ("cost_centre_id") REFERENCES "public"."cost_centres"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_user_id_fkey" FOREIGN KEY ("customer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_provider_customer_id_fkey" FOREIGN KEY ("provider_customer_id") REFERENCES "public"."provider_customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_provider_tenant_id_fkey" FOREIGN KEY ("provider_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trucks" ADD CONSTRAINT "trucks_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trucks" ADD CONSTRAINT "trucks_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_orders" ADD CONSTRAINT "transport_orders_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_stops" ADD CONSTRAINT "transport_stops_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_stops" ADD CONSTRAINT "transport_stops_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_assignments" ADD CONSTRAINT "transport_assignments_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_assignments" ADD CONSTRAINT "transport_assignments_driver_user_id_fkey" FOREIGN KEY ("driver_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_assignments" ADD CONSTRAINT "transport_assignments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transport_assignments" ADD CONSTRAINT "transport_assignments_truck_id_fkey" FOREIGN KEY ("truck_id") REFERENCES "public"."trucks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_lines" ADD CONSTRAINT "assessment_lines_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "public"."assessment_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_orders" ADD CONSTRAINT "storage_orders_bay_id_fkey" FOREIGN KEY ("bay_id") REFERENCES "public"."bays"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_orders" ADD CONSTRAINT "storage_orders_linked_transport_order_id_fkey" FOREIGN KEY ("linked_transport_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_orders" ADD CONSTRAINT "storage_orders_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_orders" ADD CONSTRAINT "storage_orders_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "public"."storage_packages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_orders" ADD CONSTRAINT "storage_orders_pm_fk" FOREIGN KEY ("renew_payment_method_id") REFERENCES "public"."payment_methods"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_orders" ADD CONSTRAINT "storage_orders_warehouse_location_id_fkey" FOREIGN KEY ("warehouse_location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auction_events" ADD CONSTRAINT "auction_events_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auction_settings" ADD CONSTRAINT "auction_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intake_inspections" ADD CONSTRAINT "intake_inspections_bay_id_fkey" FOREIGN KEY ("bay_id") REFERENCES "public"."bays"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intake_inspections" ADD CONSTRAINT "intake_inspections_inspected_by_fkey" FOREIGN KEY ("inspected_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intake_inspections" ADD CONSTRAINT "intake_inspections_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exit_requests" ADD CONSTRAINT "exit_requests_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exit_requests" ADD CONSTRAINT "exit_requests_handover_id_fkey" FOREIGN KEY ("handover_id") REFERENCES "public"."handovers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exit_requests" ADD CONSTRAINT "exit_requests_linked_order_id_fkey" FOREIGN KEY ("linked_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exit_requests" ADD CONSTRAINT "exit_requests_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bid_retractions" ADD CONSTRAINT "bid_retractions_bid_id_fkey" FOREIGN KEY ("bid_id") REFERENCES "public"."bids"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bid_retractions" ADD CONSTRAINT "bid_retractions_by_user_id_fkey" FOREIGN KEY ("by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bid_flags" ADD CONSTRAINT "bid_flags_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_bay_id_fkey" FOREIGN KEY ("bay_id") REFERENCES "public"."bays"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."auction_events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_listing_request_id_fkey" FOREIGN KEY ("listing_request_id") REFERENCES "public"."listing_requests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_seller_tenant_id_fkey" FOREIGN KEY ("seller_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_seller_user_id_fkey" FOREIGN KEY ("seller_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bidder_profiles" ADD CONSTRAINT "bidder_profiles_bidder_tenant_id_fkey" FOREIGN KEY ("bidder_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bidder_profiles" ADD CONSTRAINT "bidder_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_doc_templates" ADD CONSTRAINT "ownership_doc_templates_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ownership_transfers_buyer_tenant_id_fkey" FOREIGN KEY ("buyer_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ownership_transfers_buyer_user_id_fkey" FOREIGN KEY ("buyer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ownership_transfers_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ownership_transfers_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ownership_transfers_seller_tenant_id_fkey" FOREIGN KEY ("seller_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ownership_transfers_seller_user_id_fkey" FOREIGN KEY ("seller_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_methods" ADD CONSTRAINT "payment_methods_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_methods" ADD CONSTRAINT "payment_methods_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_payer_tenant_id_fkey" FOREIGN KEY ("payer_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_payer_user_id_fkey" FOREIGN KEY ("payer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_payment_method_id_fkey" FOREIGN KEY ("payment_method_id") REFERENCES "public"."payment_methods"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_documents" ADD CONSTRAINT "ownership_documents_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_documents" ADD CONSTRAINT "ownership_documents_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."ownership_transfers"("order_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_claimant_tenant_id_fkey" FOREIGN KEY ("claimant_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_claimant_user_id_fkey" FOREIGN KEY ("claimant_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_hold_transaction_id_fkey" FOREIGN KEY ("hold_transaction_id") REFERENCES "public"."ledger_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_provider_tenant_id_fkey" FOREIGN KEY ("provider_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "statements" ADD CONSTRAINT "statements_pdf_file_id_fkey" FOREIGN KEY ("pdf_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "statements" ADD CONSTRAINT "statements_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_lines" ADD CONSTRAINT "settlement_lines_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_lines" ADD CONSTRAINT "settlement_lines_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "public"."settlements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_fee_invoice_id_fkey" FOREIGN KEY ("fee_invoice_id") REFERENCES "public"."invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_provider_tenant_id_fkey" FOREIGN KEY ("provider_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_accounts" ADD CONSTRAINT "credit_accounts_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_accounts" ADD CONSTRAINT "credit_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_decisions" ADD CONSTRAINT "claim_decisions_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "public"."claims"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_decisions" ADD CONSTRAINT "claim_decisions_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_requester_user_id_fkey" FOREIGN KEY ("requester_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impersonation_sessions" ADD CONSTRAINT "impersonation_sessions_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impersonation_sessions" ADD CONSTRAINT "impersonation_sessions_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impersonation_sessions" ADD CONSTRAINT "impersonation_sessions_target_user_id_fkey" FOREIGN KEY ("target_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impersonation_sessions" ADD CONSTRAINT "impersonation_sessions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impersonation_sessions" ADD CONSTRAINT "impersonation_sessions_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."tickets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_evidence" ADD CONSTRAINT "claim_evidence_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "public"."claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_evidence" ADD CONSTRAINT "claim_evidence_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_evidence" ADD CONSTRAINT "claim_evidence_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outbound_messages" ADD CONSTRAINT "outbound_messages_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "public"."notification_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outbound_messages" ADD CONSTRAINT "outbound_messages_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outbound_messages" ADD CONSTRAINT "outbound_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_activation_requests" ADD CONSTRAINT "module_activation_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_activation_requests" ADD CONSTRAINT "module_activation_requests_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_applications" ADD CONSTRAINT "provider_applications_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_applications" ADD CONSTRAINT "provider_applications_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_customers" ADD CONSTRAINT "provider_customers_linked_tenant_id_fkey" FOREIGN KEY ("linked_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_customers" ADD CONSTRAINT "provider_customers_linked_user_id_fkey" FOREIGN KEY ("linked_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_customers" ADD CONSTRAINT "provider_customers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cost_centres" ADD CONSTRAINT "cost_centres_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cost_centres" ADD CONSTRAINT "cost_centres_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_quote_file_id_fkey" FOREIGN KEY ("quote_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "public"."tickets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_won_tenant_id_fkey" FOREIGN KEY ("won_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "locations" ADD CONSTRAINT "locations_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "locations" ADD CONSTRAINT "locations_owner_tenant_id_fkey" FOREIGN KEY ("owner_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_rules" ADD CONSTRAINT "approval_rules_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "public"."approval_rules"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_points" ADD CONSTRAINT "tracking_points_driver_user_id_fkey" FOREIGN KEY ("driver_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_points" ADD CONSTRAINT "tracking_points_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_driver_user_id_fkey" FOREIGN KEY ("driver_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_otp_challenge_id_fkey" FOREIGN KEY ("otp_challenge_id") REFERENCES "public"."otp_challenges"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_signature_file_id_fkey" FOREIGN KEY ("signature_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handovers" ADD CONSTRAINT "handovers_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "public"."transport_stops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handover_certificates" ADD CONSTRAINT "handover_certificates_handover_id_fkey" FOREIGN KEY ("handover_id") REFERENCES "public"."handovers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handover_certificates" ADD CONSTRAINT "handover_certificates_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "handover_certificates" ADD CONSTRAINT "handover_certificates_pdf_file_id_fkey" FOREIGN KEY ("pdf_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_renewals" ADD CONSTRAINT "storage_renewals_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "storage_renewals" ADD CONSTRAINT "storage_renewals_payment_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bids" ADD CONSTRAINT "bids_approval_request_id_fkey" FOREIGN KEY ("approval_request_id") REFERENCES "public"."approval_requests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bids" ADD CONSTRAINT "bids_bidder_id_fkey" FOREIGN KEY ("bidder_id") REFERENCES "public"."bidder_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bids" ADD CONSTRAINT "bids_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bids" ADD CONSTRAINT "bids_placed_by_fkey" FOREIGN KEY ("placed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_api_key_id_fkey" FOREIGN KEY ("api_key_id") REFERENCES "public"."api_keys"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_impersonation_session_id_fkey" FOREIGN KEY ("impersonation_session_id") REFERENCES "public"."impersonation_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "public"."ledger_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "public"."ledger_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gateway_route_policies" ADD CONSTRAINT "gateway_route_policies_connector_key_fkey" FOREIGN KEY ("connector_key") REFERENCES "public"."gateway_connectors"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_key_fkey" FOREIGN KEY ("permission_key") REFERENCES "public"."permissions"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_prefs" ADD CONSTRAINT "notification_prefs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_features" ADD CONSTRAINT "plan_features_feature_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "public"."features"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_features" ADD CONSTRAINT "plan_features_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "addon_features" ADD CONSTRAINT "addon_features_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "public"."addons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "addon_features" ADD CONSTRAINT "addon_features_feature_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "public"."features"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_activations" ADD CONSTRAINT "module_activations_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_activations" ADD CONSTRAINT "module_activations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_counters" ADD CONSTRAINT "usage_counters_feature_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "public"."features"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_counters" ADD CONSTRAINT "usage_counters_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_id_file_id_fkey" FOREIGN KEY ("id_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_licence_file_id_fkey" FOREIGN KEY ("licence_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_selfie_file_id_fkey" FOREIGN KEY ("selfie_file_id") REFERENCES "public"."files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_truck_id_fkey" FOREIGN KEY ("truck_id") REFERENCES "public"."trucks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "vehicles_plate" ON "vehicles" USING btree ("plate_letters" text_ops,"plate_digits" text_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "vehicles_vin_per_owner" ON "vehicles" USING btree (COALESCE(owner_tenant_id uuid_ops,vin text_ops) WHERE (vin IS NOT NULL);--> statement-breakpoint
CREATE INDEX "vehicle_events_vehicle" ON "vehicle_events" USING btree ("vehicle_id" timestamptz_ops,"at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "platform_fees_current" ON "platform_fees" USING btree ("service" timestamptz_ops,"effective_from" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "photos_order" ON "photos" USING btree ("order_id" uuid_ops) WHERE (order_id IS NOT NULL);--> statement-breakpoint
CREATE INDEX "photos_vehicle_stage" ON "photos" USING btree ("vehicle_id" enum_ops,"stage" uuid_ops,"taken_at" timestamptz_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_accounts_owner_kind" ON "ledger_accounts" USING btree (owner_type uuid_ops,user_id uuid_ops,kind uuid_ops);--> statement-breakpoint
CREATE INDEX "invoices_buyer_tenant" ON "invoices" USING btree ("buyer_tenant_id" timestamptz_ops,"issued_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "invoices_issuer" ON "invoices" USING btree ("issuer_tenant_id" timestamptz_ops,"issued_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "order_status_history_order" ON "order_status_history" USING btree ("order_id" timestamptz_ops,"at" timestamptz_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "tenants_cr_unique" ON "tenants" USING btree ("cr_number" text_ops) WHERE (cr_number IS NOT NULL);--> statement-breakpoint
CREATE UNIQUE INDEX "roles_key_unique" ON "roles" USING btree (COALESCE(tenant_id text_ops,key text_ops);--> statement-breakpoint
CREATE INDEX "sessions_user_active" ON "sessions" USING btree ("user_id" uuid_ops) WHERE (revoked_at IS NULL);--> statement-breakpoint
CREATE INDEX "otp_phone_recent" ON "otp_challenges" USING btree ("phone" enum_ops,"purpose" enum_ops,"created_at" text_ops);--> statement-breakpoint
CREATE INDEX "files_tenant" ON "files" USING btree ("tenant_id" uuid_ops,"created_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "order_offers_open" ON "order_offers" USING btree ("provider_tenant_id" timestamptz_ops,"expires_at" timestamptz_ops) WHERE (status = 'offered'::text);--> statement-breakpoint
CREATE INDEX "orders_client" ON "orders" USING btree ("client_tenant_id" enum_ops,"status" timestamptz_ops,"created_at" timestamptz_ops) WHERE (client_tenant_id IS NOT NULL);--> statement-breakpoint
CREATE INDEX "orders_customer" ON "orders" USING btree ("customer_user_id" timestamptz_ops,"created_at" uuid_ops) WHERE (customer_user_id IS NOT NULL);--> statement-breakpoint
CREATE INDEX "orders_provider" ON "orders" USING btree ("provider_tenant_id" enum_ops,"status" enum_ops,"created_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "orders_vehicle" ON "orders" USING btree ("vehicle_id" uuid_ops,"created_at" uuid_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "transport_assignments_active" ON "transport_assignments" USING btree ("order_id" uuid_ops) WHERE (released_at IS NULL);--> statement-breakpoint
CREATE UNIQUE INDEX "bays_one_active_storage" ON "storage_orders" USING btree ("bay_id" uuid_ops) WHERE ((bay_id IS NOT NULL) AND (end_date IS NULL));--> statement-breakpoint
CREATE INDEX "listings_event" ON "listings" USING btree ("event_id" uuid_ops,"closes_at" timestamptz_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "bidder_profiles_tenant" ON "bidder_profiles" USING btree ("bidder_tenant_id" uuid_ops) WHERE (bidder_tenant_id IS NOT NULL);--> statement-breakpoint
CREATE UNIQUE INDEX "bidder_profiles_user" ON "bidder_profiles" USING btree ("user_id" uuid_ops) WHERE (user_id IS NOT NULL);--> statement-breakpoint
CREATE UNIQUE INDEX "payment_methods_one_default" ON "payment_methods" USING btree (COALESCE(user_id uuid_ops) WHERE (is_default AND (deleted_at IS NULL));--> statement-breakpoint
CREATE INDEX "payments_order" ON "payments" USING btree ("order_id" uuid_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "addresses_one_default" ON "addresses" USING btree ("user_id" uuid_ops) WHERE is_default;--> statement-breakpoint
CREATE INDEX "claims_provider" ON "claims" USING btree ("provider_tenant_id" uuid_ops,"status" uuid_ops);--> statement-breakpoint
CREATE INDEX "tickets_queue" ON "tickets" USING btree ("status" timestamptz_ops,"sla_due_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "tickets_tenant" ON "tickets" USING btree ("tenant_id" timestamptz_ops,"created_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "notifications_inbox" ON "notifications" USING btree ("user_id" timestamptz_ops,"created_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "notifications_unread" ON "notifications" USING btree ("user_id" uuid_ops) WHERE (read_at IS NULL);--> statement-breakpoint
CREATE INDEX "outbound_messages_vendor_id" ON "outbound_messages" USING btree ("vendor" text_ops,"vendor_message_id" text_ops);--> statement-breakpoint
CREATE INDEX "gateway_call_logs_time" ON "gateway_call_logs" USING btree ("created_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "outbox_unpublished" ON "outbox_events" USING btree ("id" int8_ops) WHERE (published_at IS NULL);--> statement-breakpoint
CREATE INDEX "provider_customers_cr" ON "provider_customers" USING btree ("cr_number" text_ops);--> statement-breakpoint
CREATE INDEX "provider_customers_phone" ON "provider_customers" USING btree ("phone" text_ops);--> statement-breakpoint
CREATE INDEX "locations_city_type" ON "locations" USING btree ("city_id" uuid_ops,"type" uuid_ops) WHERE (status = 'active'::text);--> statement-breakpoint
CREATE INDEX "approval_requests_open" ON "approval_requests" USING btree ("tenant_id" uuid_ops,"status" uuid_ops) WHERE (status = 'pending'::approval_status);--> statement-breakpoint
CREATE INDEX "tracking_points_order" ON "tracking_points" USING btree ("order_id" timestamptz_ops,"at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "bids_listing" ON "bids" USING btree ("listing_id" int8_ops,"amount_minor" int8_ops) WHERE ((retracted_at IS NULL) AND counted);--> statement-breakpoint
CREATE INDEX "audit_events_category" ON "audit_events" USING btree ("category" text_ops,"at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "audit_events_tenant" ON "audit_events" USING btree ("tenant_id" uuid_ops,"at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "ledger_entries_account" ON "ledger_entries" USING btree ("account_id" int8_ops,"id" int8_ops);--> statement-breakpoint
CREATE INDEX "ledger_entries_tx" ON "ledger_entries" USING btree ("transaction_id" uuid_ops);--> statement-breakpoint
CREATE VIEW "public"."ledger_balances" AS (SELECT a.id AS account_id, a.owner_type, a.tenant_id, a.user_id, a.provider_customer_id, a.kind, COALESCE(sum(e.credit_minor - e.debit_minor), 0::numeric) AS credit_balance_minor FROM ledger_accounts a LEFT JOIN ledger_entries e ON e.account_id = a.id GROUP BY a.id);--> statement-breakpoint
CREATE VIEW "public"."wallet_balances" WITH (security_invoker = true) AS (SELECT user_id, credit_balance_minor AS balance_minor FROM ledger_balances b WHERE kind = 'wallet'::text AND owner_type = 'user'::text);--> statement-breakpoint
CREATE VIEW "public"."credit_usage" WITH (security_invoker = true) AS (SELECT tenant_id, limit_minor, COALESCE(( SELECT - b.credit_balance_minor FROM ledger_balances b WHERE b.owner_type = 'tenant'::text AND b.tenant_id = c.tenant_id AND b.kind = 'credit_receivable'::text), 0::numeric) AS used_minor FROM credit_accounts c);--> statement-breakpoint
CREATE VIEW "public"."auction_events_public" AS (SELECT id, tenant_id, title, format, visibility, starts_at, ends_at, status FROM auction_events WHERE status = ANY (ARRAY['scheduled'::text, 'live'::text, 'paused'::text, 'closed'::text]));--> statement-breakpoint
CREATE VIEW "public"."listings_public" AS (SELECT l.id, l.code, l.tenant_id, l.event_id, l.lot_no, l.vehicle_id, l.start_minor, l.increment_minor, l.location_kind, l.location_id, l.viewing_hours, l.inspection, l.closes_at, l.current_bid_minor, l.bid_count, l.reserve_minor IS NOT NULL AND COALESCE(l.current_bid_minor, 0::bigint) >= l.reserve_minor AS reserve_met, l.status, v.year, v.color, v.odometer_km, v.trim_id, v.cover_file_id FROM listings l JOIN vehicles v ON v.id = l.vehicle_id WHERE l.status = ANY (ARRAY['published'::text, 'live'::text, 'sold'::text, 'below_reserve'::text, 'closed'::text]));--> statement-breakpoint
CREATE POLICY "p_read" ON "trims" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_tenant" ON "tenant_addons" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_read" ON "features" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_read" ON "platform_settings" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_colleagues" ON "users" AS PERMISSIVE FOR SELECT TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM memberships m
  WHERE ((m.user_id = users.id) AND (m.tenant_id = app.current_tenant())))));--> statement-breakpoint
CREATE POLICY "p_self" ON "users" AS PERMISSIVE FOR ALL TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_own" ON "devices" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((user_id = app.current_user_id())) WITH CHECK ((user_id = app.current_user_id()));--> statement-breakpoint
CREATE POLICY "p_read" ON "brands" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_read" ON "models" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_own" ON "legal_acceptances" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((user_id = app.current_user_id()) OR (tenant_id = app.current_tenant()))) WITH CHECK (((user_id = app.current_user_id()) OR (tenant_id = app.current_tenant())));--> statement-breakpoint
CREATE POLICY "p_handler" ON "vehicles" AS PERMISSIVE FOR SELECT TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.vehicle_id = vehicles.id))));--> statement-breakpoint
CREATE POLICY "p_owner" ON "vehicles" AS PERMISSIVE FOR ALL TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_parent" ON "application_documents" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM provider_applications x
  WHERE (x.id = application_documents.application_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM provider_applications x
  WHERE (x.id = application_documents.application_id))));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "tenant_overrides" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_parent" ON "vehicle_events" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM vehicles x
  WHERE (x.id = vehicle_events.vehicle_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM vehicles x
  WHERE (x.id = vehicle_events.vehicle_id))));--> statement-breakpoint
CREATE POLICY "p_read" ON "platform_fees" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_tenant" ON "transport_rates" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_parent" ON "approval_steps" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM approval_requests x
  WHERE (x.id = approval_steps.request_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM approval_requests x
  WHERE (x.id = approval_steps.request_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "bulk_rows" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM bulk_batches x
  WHERE (x.id = bulk_rows.batch_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM bulk_batches x
  WHERE (x.id = bulk_rows.batch_id))));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "bulk_batches" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_vehicle" ON "photos" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.id = photos.vehicle_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.id = photos.vehicle_id))));--> statement-breakpoint
CREATE POLICY "p_vehicle" ON "damage_marks" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.id = damage_marks.vehicle_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.id = damage_marks.vehicle_id))));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "driver_invites" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "bays" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_party" ON "assessment_jobs" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((centre_tenant_id = app.current_tenant()) OR (requested_by_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = assessment_jobs.trip_order_id))))) WITH CHECK (((centre_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = assessment_jobs.trip_order_id)))));--> statement-breakpoint
CREATE POLICY "p_party" ON "listing_requests" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((provider_tenant_id = app.current_tenant()) OR (seller_user_id = app.current_user_id()) OR (seller_tenant_id = app.current_tenant()))) WITH CHECK (((provider_tenant_id = app.current_tenant()) OR (seller_user_id = app.current_user_id()) OR (seller_tenant_id = app.current_tenant())));--> statement-breakpoint
CREATE POLICY "p_party" ON "sales" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((EXISTS ( SELECT 1
   FROM listings l
  WHERE (l.id = sales.listing_id))) OR (EXISTS ( SELECT 1
   FROM bidder_profiles b
  WHERE ((b.id = sales.winner_bidder_id) AND ((b.user_id = app.current_user_id()) OR (b.bidder_tenant_id = app.current_tenant()))))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM listings l
  WHERE ((l.id = sales.listing_id) AND (l.tenant_id = app.current_tenant())))));--> statement-breakpoint
CREATE POLICY "p_party" ON "deposits" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((auction_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM bidder_profiles b
  WHERE ((b.id = deposits.bidder_id) AND ((b.user_id = app.current_user_id()) OR (b.bidder_tenant_id = app.current_tenant()))))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM bidder_profiles b
  WHERE ((b.id = deposits.bidder_id) AND ((b.user_id = app.current_user_id()) OR (b.bidder_tenant_id = app.current_tenant()))))));--> statement-breakpoint
CREATE POLICY "p_own" ON "ledger_accounts" AS PERMISSIVE FOR SELECT TO "caraj_app" USING ((((owner_type = 'tenant'::text) AND (tenant_id = app.current_tenant())) OR ((owner_type = 'user'::text) AND (user_id = app.current_user_id()))));--> statement-breakpoint
CREATE POLICY "p_party" ON "invoices" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (((issuer_tenant_id = app.current_tenant()) OR (buyer_tenant_id = app.current_tenant()) OR (buyer_user_id = app.current_user_id())));--> statement-breakpoint
CREATE POLICY "p_parent" ON "order_status_history" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = order_status_history.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = order_status_history.order_id))));--> statement-breakpoint
CREATE POLICY "p_update" ON "tenants" AS PERMISSIVE FOR UPDATE TO "caraj_app" USING ((id = app.current_tenant())) WITH CHECK ((id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_self" ON "tenants" AS PERMISSIVE FOR SELECT TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_write" ON "roles" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_read" ON "roles" AS PERMISSIVE FOR SELECT TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_tenant" ON "branches" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_own" ON "sessions" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((user_id = app.current_user_id())) WITH CHECK ((user_id = app.current_user_id()));--> statement-breakpoint
CREATE POLICY "p_own" ON "memberships" AS PERMISSIVE FOR SELECT TO "caraj_app" USING ((user_id = app.current_user_id()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "memberships" AS PERMISSIVE FOR ALL TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_tenant" ON "api_keys" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_via_parent" ON "files" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (((EXISTS ( SELECT 1
   FROM photos p
  WHERE (p.file_id = files.id))) OR (EXISTS ( SELECT 1
   FROM invoices i
  WHERE ((i.pdf_file_id = files.id) OR (i.xml_file_id = files.id)))) OR (EXISTS ( SELECT 1
   FROM handover_certificates h
  WHERE (h.pdf_file_id = files.id))) OR (EXISTS ( SELECT 1
   FROM claim_evidence e
  WHERE (e.file_id = files.id))) OR (EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.cover_file_id = files.id)))));--> statement-breakpoint
CREATE POLICY "p_owner" ON "files" AS PERMISSIVE FOR ALL TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_tenant" ON "storage_rates" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_public_read" ON "storage_packages" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (active);--> statement-breakpoint
CREATE POLICY "p_tenant" ON "storage_packages" AS PERMISSIVE FOR ALL TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_party" ON "order_offers" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((provider_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = order_offers.order_id))))) WITH CHECK (((provider_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = order_offers.order_id)))));--> statement-breakpoint
CREATE POLICY "p_read" ON "cities" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_read" ON "plans" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_read" ON "permissions" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_read" ON "legal_documents" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_read" ON "notification_templates" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_party" ON "quotes" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((requested_by = app.current_user_id()) OR (client_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()))) WITH CHECK (((requested_by = app.current_user_id()) OR (client_tenant_id = app.current_tenant())));--> statement-breakpoint
CREATE POLICY "p_party" ON "orders" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((client_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()) OR (customer_user_id = app.current_user_id()) OR (EXISTS ( SELECT 1
   FROM provider_customers c
  WHERE ((c.id = orders.provider_customer_id) AND (c.linked_user_id = app.current_user_id())))))) WITH CHECK (((client_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()) OR (customer_user_id = app.current_user_id())));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "trucks" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_parent" ON "transport_orders" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_orders.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_orders.order_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "transport_stops" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_stops.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_stops.order_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "transport_assignments" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_assignments.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_assignments.order_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "assessment_lines" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM assessment_jobs x
  WHERE (x.id = assessment_lines.job_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM assessment_jobs x
  WHERE (x.id = assessment_lines.job_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "storage_orders" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = storage_orders.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = storage_orders.order_id))));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "auction_events" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "auction_settings" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_parent" ON "intake_inspections" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = intake_inspections.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = intake_inspections.order_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "exit_requests" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = exit_requests.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = exit_requests.order_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "bid_retractions" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM bids x
  WHERE (x.id = bid_retractions.bid_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM bids x
  WHERE (x.id = bid_retractions.bid_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "bid_flags" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM listings x
  WHERE (x.id = bid_flags.listing_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM listings x
  WHERE (x.id = bid_flags.listing_id))));--> statement-breakpoint
CREATE POLICY "p_seller" ON "listings" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (((seller_user_id = app.current_user_id()) OR (seller_tenant_id = app.current_tenant())));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "listings" AS PERMISSIVE FOR ALL TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_own" ON "bidder_profiles" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((user_id = app.current_user_id()) OR (bidder_tenant_id = app.current_tenant()))) WITH CHECK (((user_id = app.current_user_id()) OR (bidder_tenant_id = app.current_tenant())));--> statement-breakpoint
CREATE POLICY "p_house" ON "bidder_profiles" AS PERMISSIVE FOR SELECT TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_public_read" ON "ownership_doc_templates" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (active);--> statement-breakpoint
CREATE POLICY "p_tenant" ON "ownership_doc_templates" AS PERMISSIVE FOR ALL TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_parent" ON "ownership_transfers" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = ownership_transfers.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = ownership_transfers.order_id))));--> statement-breakpoint
CREATE POLICY "p_own" ON "payment_methods" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((user_id = app.current_user_id()) OR (tenant_id = app.current_tenant()))) WITH CHECK (((user_id = app.current_user_id()) OR (tenant_id = app.current_tenant())));--> statement-breakpoint
CREATE POLICY "p_party" ON "payments" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((payer_user_id = app.current_user_id()) OR (payer_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = payments.order_id))))) WITH CHECK (((payer_user_id = app.current_user_id()) OR (payer_tenant_id = app.current_tenant())));--> statement-breakpoint
CREATE POLICY "p_own" ON "addresses" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((user_id = app.current_user_id())) WITH CHECK ((user_id = app.current_user_id()));--> statement-breakpoint
CREATE POLICY "p_parent" ON "ownership_documents" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM ownership_transfers x
  WHERE (x.order_id = ownership_documents.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM ownership_transfers x
  WHERE (x.order_id = ownership_documents.order_id))));--> statement-breakpoint
CREATE POLICY "p_party" ON "claims" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((claimant_user_id = app.current_user_id()) OR (claimant_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()))) WITH CHECK (((claimant_user_id = app.current_user_id()) OR (claimant_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant())));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "statements" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_parent" ON "invoice_lines" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM invoices x
  WHERE (x.id = invoice_lines.invoice_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM invoices x
  WHERE (x.id = invoice_lines.invoice_id))));--> statement-breakpoint
CREATE POLICY "p_read" ON "auction_platform_rules" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_parent" ON "settlement_lines" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM settlements x
  WHERE (x.id = settlement_lines.settlement_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM settlements x
  WHERE (x.id = settlement_lines.settlement_id))));--> statement-breakpoint
CREATE POLICY "p_party" ON "refunds" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (((user_id = app.current_user_id()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = refunds.order_id)))));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "settlements" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((provider_tenant_id = app.current_tenant())) WITH CHECK ((provider_tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "credit_accounts" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_customer_action" ON "claim_decisions" AS PERMISSIVE FOR UPDATE TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM claims c
  WHERE ((c.id = claim_decisions.claim_id) AND ((c.claimant_user_id = app.current_user_id()) OR (c.claimant_tenant_id = app.current_tenant()))))));--> statement-breakpoint
CREATE POLICY "p_read" ON "claim_decisions" AS PERMISSIVE FOR SELECT TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_party" ON "tickets" AS PERMISSIVE FOR ALL TO "caraj_app" USING (((tenant_id = app.current_tenant()) OR (requester_user_id = app.current_user_id()))) WITH CHECK (((tenant_id = app.current_tenant()) OR (requester_user_id = app.current_user_id())));--> statement-breakpoint
CREATE POLICY "p_write" ON "ticket_messages" AS PERMISSIVE FOR INSERT TO "caraj_app" WITH CHECK (((NOT internal) AND (EXISTS ( SELECT 1
   FROM tickets t
  WHERE (t.id = ticket_messages.ticket_id)))));--> statement-breakpoint
CREATE POLICY "p_visible" ON "ticket_messages" AS PERMISSIVE FOR SELECT TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_subject" ON "impersonation_sessions" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (((tenant_id = app.current_tenant()) OR (target_user_id = app.current_user_id())));--> statement-breakpoint
CREATE POLICY "p_own" ON "notifications" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((user_id = app.current_user_id())) WITH CHECK ((user_id = app.current_user_id()));--> statement-breakpoint
CREATE POLICY "p_parent" ON "claim_evidence" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM claims x
  WHERE (x.id = claim_evidence.claim_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM claims x
  WHERE (x.id = claim_evidence.claim_id))));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "module_activation_requests" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "provider_applications" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "provider_customers" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "cost_centres" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_read" ON "addons" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_read" ON "locations" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_tenant" ON "approval_rules" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "approval_requests" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_parent" ON "tracking_points" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = tracking_points.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = tracking_points.order_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "handovers" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = handovers.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = handovers.order_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "handover_certificates" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = handover_certificates.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = handover_certificates.order_id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "storage_renewals" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = storage_renewals.order_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = storage_renewals.order_id))));--> statement-breakpoint
CREATE POLICY "p_own" ON "bids" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM bidder_profiles b
  WHERE ((b.id = bids.bidder_id) AND ((b.user_id = app.current_user_id()) OR (b.bidder_tenant_id = app.current_tenant())))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM bidder_profiles b
  WHERE ((b.id = bids.bidder_id) AND ((b.user_id = app.current_user_id()) OR (b.bidder_tenant_id = app.current_tenant()))))));--> statement-breakpoint
CREATE POLICY "p_house" ON "bids" AS PERMISSIVE FOR SELECT TO "caraj_app";--> statement-breakpoint
CREATE POLICY "p_append" ON "audit_events" AS PERMISSIVE FOR INSERT TO "caraj_app" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "p_own" ON "ledger_entries" AS PERMISSIVE FOR SELECT TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM ledger_accounts a
  WHERE (a.id = ledger_entries.account_id))));--> statement-breakpoint
CREATE POLICY "p_own" ON "ledger_transactions" AS PERMISSIVE FOR SELECT TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM ledger_entries e
  WHERE (e.transaction_id = ledger_transactions.id))));--> statement-breakpoint
CREATE POLICY "p_parent" ON "role_permissions" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((EXISTS ( SELECT 1
   FROM roles x
  WHERE (x.id = role_permissions.role_id)))) WITH CHECK ((EXISTS ( SELECT 1
   FROM roles x
  WHERE (x.id = role_permissions.role_id))));--> statement-breakpoint
CREATE POLICY "p_own" ON "notification_prefs" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((user_id = app.current_user_id())) WITH CHECK ((user_id = app.current_user_id()));--> statement-breakpoint
CREATE POLICY "p_read" ON "plan_features" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_read" ON "addon_features" AS PERMISSIVE FOR SELECT TO "caraj_app" USING (true);--> statement-breakpoint
CREATE POLICY "p_tenant" ON "module_activations" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "usage_counters" AS PERMISSIVE FOR ALL TO "caraj_app" USING ((tenant_id = app.current_tenant())) WITH CHECK ((tenant_id = app.current_tenant()));--> statement-breakpoint
CREATE POLICY "p_self" ON "driver_profiles" AS PERMISSIVE FOR SELECT TO "caraj_app" USING ((user_id = app.current_user_id()));--> statement-breakpoint
CREATE POLICY "p_tenant" ON "driver_profiles" AS PERMISSIVE FOR ALL TO "caraj_app";
*/
// @ts-nocheck
/* eslint-disable */
import { pgTable, foreignKey, unique, pgPolicy, uuid, text, smallint, boolean, timestamp, check, type AnyPgColumn, inet, index, uniqueIndex, integer, date, bigint, jsonb, doublePrecision, char, numeric, real, primaryKey, pgView, pgEnum } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { citext, bytea } from '../custom-types';

export const approvalStatus = pgEnum("approval_status", ['not_required', 'pending', 'approved', 'rejected'])
export const bodyType = pgEnum("body_type", ['sedan', 'hatchback', 'suv', 'pickup', 'van', 'truck', 'coupe'])
export const channel = pgEnum("channel", ['in_app', 'sms', 'email', 'push'])
export const claimStatus = pgEnum("claim_status", ['new', 'awaiting_provider', 'awaiting_decision', 'decided', 'appealed', 'closed', 'rejected', 'withdrawn'])
export const customerConfirmation = pgEnum("customer_confirmation", ['not_required', 'pending', 'confirmed', 'rejected'])
export const customerKind = pgEnum("customer_kind", ['company', 'individual', 'external'])
export const featureType = pgEnum("feature_type", ['boolean', 'limit', 'monthly_limit', 'metered'])
export const feeModel = pgEnum("fee_model", ['per_order', 'monthly', 'both'])
export const fileStatus = pgEnum("file_status", ['pending', 'scanning', 'ready', 'infected', 'deleted'])
export const fuelType = pgEnum("fuel_type", ['petrol', 'diesel', 'hybrid', 'ev'])
export const invoiceKind = pgEnum("invoice_kind", ['customer_b2b', 'customer_b2c', 'platform_fee', 'storage_monthly', 'auction_buyer', 'auction_seller', 'credit_note'])
export const locationType = pgEnum("location_type", ['warehouse', 'assessment_centre', 'workshop', 'auction_yard', 'other'])
export const moduleKey = pgEnum("module_key", ['transport', 'storage', 'auction', 'ownership', 'assessment'])
export const moduleState = pgEnum("module_state", ['off', 'review', 'on'])
export const orderSource = pgEnum("order_source", ['web', 'app', 'bulk', 'api', 'provider_manual', 'auction'])
export const orderStatus = pgEnum("order_status", ['draft', 'awaiting_approval', 'awaiting_customer', 'pending_provider', 'accepted', 'assigned', 'in_progress', 'delivered', 'completed', 'cancelled', 'rejected', 'expired'])
export const otpPurpose = pgEnum("otp_purpose", ['login', 'signup', 'mfa', 'handover', 'phone_change', 'consent', 'exit', 'driver_invite'])
export const payMethod = pgEnum("pay_method", ['mada', 'apple_pay', 'stc_pay', 'card', 'wallet', 'credit', 'bank_transfer', 'cash_recorded'])
export const paymentMode = pgEnum("payment_mode", ['escrow', 'credit', 'pay_at_exit', 'offline_recorded'])
export const paymentStatus = pgEnum("payment_status", ['initiated', 'authorized', 'captured', 'partially_refunded', 'refunded', 'failed', 'cancelled'])
export const photoAngle = pgEnum("photo_angle", ['front', 'back', 'left', 'right', 'front_left', 'front_right', 'rear_left', 'rear_right', 'odometer', 'fuel', 'interior', 'damage', 'document', 'other'])
export const photoStage = pgEnum("photo_stage", ['pickup', 'delivery', 'intake', 'exit', 'assessment', 'listing', 'claim', 'garage'])
export const plateType = pgEnum("plate_type", ['private', 'transport', 'truck', 'motorcycle', 'diplomatic', 'temporary'])
export const roleScope = pgEnum("role_scope", ['platform', 'tenant'])
export const serviceKind = pgEnum("service_kind", ['transport', 'storage', 'auction', 'ownership', 'assessment'])
export const tenantStatus = pgEnum("tenant_status", ['pending', 'active', 'suspended', 'closed'])
export const tenantType = pgEnum("tenant_type", ['company', 'provider'])
export const ticketStatus = pgEnum("ticket_status", ['open', 'pending_customer', 'resolved', 'closed'])
export const transmissionType = pgEnum("transmission_type", ['auto', 'manual'])
export const userStatus = pgEnum("user_status", ['active', 'locked', 'suspended', 'deleted'])
export const zatcaStatus = pgEnum("zatca_status", ['draft', 'queued', 'reported', 'cleared', 'rejected', 'not_applicable'])


export const trims = pgTable("trims", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	modelId: uuid("model_id").notNull(),
	name: text().notNull(),
	yearFrom: smallint("year_from").notNull(),
	yearTo: smallint("year_to"),
	bodyType: bodyType("body_type").notNull(),
	fuel: fuelType().notNull(),
	transmission: transmissionType().notNull(),
	active: boolean().default(true).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.modelId],
			foreignColumns: [models.id],
			name: "trims_model_id_fkey"
		}),
	unique("trims_model_id_name_year_from_key").on(table.modelId, table.name, table.yearFrom),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const tenantAddons = pgTable("tenant_addons", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	addonId: uuid("addon_id").notNull(),
	startsAt: timestamp("starts_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	endsAt: timestamp("ends_at", { withTimezone: true, mode: 'string' }),
	activatedBy: uuid("activated_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.activatedBy],
			foreignColumns: [users.id],
			name: "tenant_addons_activated_by_fkey"
		}),
	foreignKey({
			columns: [table.addonId],
			foreignColumns: [addons.id],
			name: "tenant_addons_addon_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "tenant_addons_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const features = pgTable("features", {
	key: text().primaryKey().notNull(),
	nameAr: text("name_ar").notNull(),
	module: text().notNull(),
	type: featureType().notNull(),
	unitAr: text("unit_ar"),
}, (table) => [
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
	check("features_module_check", sql`module = ANY (ARRAY['transport'::text, 'storage'::text, 'auction'::text, 'ownership'::text, 'assessment'::text, 'general'::text])`),
]);

export const platformSettings = pgTable("platform_settings", {
	key: text().primaryKey().notNull(),
	value: text().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const users = pgTable("users", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('US'::text)`).notNull(),
	phone: text().notNull(),
	phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true, mode: 'string' }),
	// TODO: failed to parse database type 'citext'
	email: citext("email"),
	emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true, mode: 'string' }),
	name: text().notNull(),
	passwordHash: text("password_hash"),
	// TODO: failed to parse database type 'bytea'
	nationalIdEnc: bytea("national_id_enc"),
	nationalIdLast4: text("national_id_last4"),
	nafathVerifiedAt: timestamp("nafath_verified_at", { withTimezone: true, mode: 'string' }),
	locale: text().default('ar').notNull(),
	status: userStatus().default('active').notNull(),
	isPlatformStaff: boolean("is_platform_staff").default(false).notNull(),
	mfaRequired: boolean("mfa_required").default(false).notNull(),
	failedOtpCount: smallint("failed_otp_count").default(0).notNull(),
	lockedUntil: timestamp("locked_until", { withTimezone: true, mode: 'string' }),
	lastLoginAt: timestamp("last_login_at", { withTimezone: true, mode: 'string' }),
	avatarFileId: uuid("avatar_file_id"),
	deletedAt: timestamp("deleted_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.avatarFileId],
			foreignColumns: [files.id],
			name: "users_avatar_fk"
		}),
	unique("users_code_key").on(table.code),
	unique("users_phone_key").on(table.phone),
	unique("users_email_key").on(table.email),
	pgPolicy("p_colleagues", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM memberships m
  WHERE ((m.user_id = users.id) AND (m.tenant_id = app.current_tenant()))))` }),
	pgPolicy("p_self", { as: "permissive", for: "all", to: ["caraj_app"] }),
	check("users_locale_check", sql`locale = ANY (ARRAY['ar'::text, 'en'::text])`),
	check("users_phone_check", sql`(phone ~ '^\+9665[0-9]{8}$'::text) OR (phone ~ '^\+[1-9][0-9]{7,14}$'::text)`),
]);

export const devices = pgTable("devices", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	platform: text().notNull(),
	name: text(),
	pushToken: text("push_token"),
	trusted: boolean().default(false).notNull(),
	lastSeenAt: timestamp("last_seen_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "devices_user_id_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(user_id = app.current_user_id())`, withCheck: sql`(user_id = app.current_user_id())`  }),
	check("devices_platform_check", sql`platform = ANY (ARRAY['web'::text, 'ios'::text, 'android'::text])`),
]);

export const brands = pgTable("brands", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	nameAr: text("name_ar").notNull(),
	nameEn: text("name_en").notNull(),
	active: boolean().default(true).notNull(),
}, (table) => [
	unique("brands_name_ar_key").on(table.nameAr),
	unique("brands_name_en_key").on(table.nameEn),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const models = pgTable("models", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	brandId: uuid("brand_id").notNull(),
	nameAr: text("name_ar").notNull(),
	nameEn: text("name_en").notNull(),
	active: boolean().default(true).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.brandId],
			foreignColumns: [brands.id],
			name: "models_brand_id_fkey"
		}),
	unique("models_brand_id_name_en_key").on(table.brandId, table.nameEn),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const legalAcceptances = pgTable("legal_acceptances", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	documentId: uuid("document_id").notNull(),
	userId: uuid("user_id"),
	tenantId: uuid("tenant_id"),
	signedBy: uuid("signed_by"),
	nafathRef: text("nafath_ref"),
	ip: inet(),
	acceptedAt: timestamp("accepted_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.documentId],
			foreignColumns: [legalDocuments.id],
			name: "legal_acceptances_document_id_fkey"
		}),
	foreignKey({
			columns: [table.signedBy],
			foreignColumns: [users.id],
			name: "legal_acceptances_signed_by_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "legal_acceptances_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "legal_acceptances_user_id_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((user_id = app.current_user_id()) OR (tenant_id = app.current_tenant()))`, withCheck: sql`((user_id = app.current_user_id()) OR (tenant_id = app.current_tenant()))`  }),
	check("legal_acceptances_check", sql`(user_id IS NOT NULL) OR (tenant_id IS NOT NULL)`),
]);

export const vehicles = pgTable("vehicles", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('VH'::text)`).notNull(),
	ownerTenantId: uuid("owner_tenant_id"),
	ownerUserId: uuid("owner_user_id"),
	ownerCustomerId: uuid("owner_customer_id"),
	trimId: uuid("trim_id"),
	makeText: text("make_text"),
	year: smallint().notNull(),
	color: text(),
	vin: text(),
	plateLetters: text("plate_letters"),
	plateDigits: text("plate_digits"),
	plateType: plateType("plate_type").default('private').notNull(),
	odometerKm: integer("odometer_km"),
	registrationExpiresOn: date("registration_expires_on"),
	insuranceExpiresOn: date("insurance_expires_on"),
	costCentreId: uuid("cost_centre_id"),
	status: text().default('with_owner').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	estimatedValueMinor: bigint("estimated_value_minor", { mode: "number" }),
	coverFileId: uuid("cover_file_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("vehicles_plate").using("btree", table.plateLetters.asc().nullsLast().op("text_ops"), table.plateDigits.asc().nullsLast().op("text_ops")),
	uniqueIndex("vehicles_vin_per_owner").using("btree", sql`COALESCE(owner_tenant_id`, sql`vin`).where(sql`(vin IS NOT NULL)`),
	foreignKey({
			columns: [table.costCentreId],
			foreignColumns: [costCentres.id],
			name: "vehicles_cost_centre_fk"
		}),
	foreignKey({
			columns: [table.coverFileId],
			foreignColumns: [files.id],
			name: "vehicles_cover_file_id_fkey"
		}),
	foreignKey({
			columns: [table.ownerCustomerId],
			foreignColumns: [providerCustomers.id],
			name: "vehicles_owner_customer_id_fkey"
		}),
	foreignKey({
			columns: [table.ownerTenantId],
			foreignColumns: [tenants.id],
			name: "vehicles_owner_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.ownerUserId],
			foreignColumns: [users.id],
			name: "vehicles_owner_user_id_fkey"
		}),
	foreignKey({
			columns: [table.trimId],
			foreignColumns: [trims.id],
			name: "vehicles_trim_id_fkey"
		}),
	unique("vehicles_code_key").on(table.code),
	pgPolicy("p_handler", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.vehicle_id = vehicles.id)))` }),
	pgPolicy("p_owner", { as: "permissive", for: "all", to: ["caraj_app"] }),
	check("vehicles_check", sql`num_nonnulls(owner_tenant_id, owner_user_id, owner_customer_id) = 1`),
	check("vehicles_plate_digits_check", sql`plate_digits ~ '^[0-9]{1,4}$'::text`),
	check("vehicles_plate_letters_check", sql`plate_letters ~ '^[A-Z]{1,3}$'::text`),
	check("vehicles_status_check", sql`status = ANY (ARRAY['with_owner'::text, 'in_warehouse'::text, 'in_transit'::text, 'at_assessment'::text, 'in_auction'::text, 'sold'::text, 'archived'::text])`),
	check("vehicles_vin_check", sql`(vin IS NULL) OR (vin ~ '^[A-HJ-NPR-Z0-9]{17}$'::text)`),
	check("vehicles_year_check", sql`(year >= 1980) AND (year <= 2100)`),
]);

export const applicationDocuments = pgTable("application_documents", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	applicationId: uuid("application_id").notNull(),
	type: text().notNull(),
	fileId: uuid("file_id"),
	autoCheck: text("auto_check").default('none').notNull(),
	status: text().default('uploaded').notNull(),
	reviewerNote: text("reviewer_note"),
	expiresOn: date("expires_on"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.applicationId],
			foreignColumns: [providerApplications.id],
			name: "application_documents_application_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.fileId],
			foreignColumns: [files.id],
			name: "application_documents_file_id_fkey"
		}),
	unique("application_documents_application_id_type_key").on(table.applicationId, table.type),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM provider_applications x
  WHERE (x.id = application_documents.application_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM provider_applications x
  WHERE (x.id = application_documents.application_id)))`  }),
	check("application_documents_auto_check_check", sql`auto_check = ANY (ARRAY['wathq'::text, 'national_address'::text, 'none'::text])`),
	check("application_documents_status_check", sql`status = ANY (ARRAY['missing'::text, 'uploaded'::text, 'ok'::text, 'rejected'::text])`),
	check("application_documents_type_check", sql`type = ANY (ARRAY['cr'::text, 'vat_cert'::text, 'national_address'::text, 'iban_letter'::text, 'insurance'::text, 'signatory_id'::text, 'authorization_letter'::text, 'activity_licence'::text, 'other'::text])`),
]);

export const tenantOverrides = pgTable("tenant_overrides", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	featureKey: text("feature_key").notNull(),
	enabled: boolean(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	limitValue: bigint("limit_value", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceMinor: bigint("price_minor", { mode: "number" }),
	reason: text().notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }),
	createdBy: uuid("created_by").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "tenant_overrides_created_by_fkey"
		}),
	foreignKey({
			columns: [table.featureKey],
			foreignColumns: [features.key],
			name: "tenant_overrides_feature_key_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "tenant_overrides_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const vehicleEvents = pgTable("vehicle_events", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "vehicle_events_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	vehicleId: uuid("vehicle_id").notNull(),
	type: text().notNull(),
	refType: text("ref_type"),
	refId: uuid("ref_id"),
	refCode: text("ref_code"),
	actorUserId: uuid("actor_user_id"),
	actorLabel: text("actor_label"),
	at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	data: jsonb().default({}).notNull(),
}, (table) => [
	index("vehicle_events_vehicle").using("btree", table.vehicleId.asc().nullsLast().op("timestamptz_ops"), table.at.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.actorUserId],
			foreignColumns: [users.id],
			name: "vehicle_events_actor_user_id_fkey"
		}),
	foreignKey({
			columns: [table.vehicleId],
			foreignColumns: [vehicles.id],
			name: "vehicle_events_vehicle_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM vehicles x
  WHERE (x.id = vehicle_events.vehicle_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM vehicles x
  WHERE (x.id = vehicle_events.vehicle_id)))`  }),
]);

export const platformFees = pgTable("platform_fees", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	service: serviceKind().notNull(),
	kind: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	fixedMinor: bigint("fixed_minor", { mode: "number" }),
	percentBp: integer("percent_bp"),
	chargedTo: text("charged_to").default('provider').notNull(),
	effectiveFrom: timestamp("effective_from", { withTimezone: true, mode: 'string' }).notNull(),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("platform_fees_current").using("btree", table.service.asc().nullsLast().op("timestamptz_ops"), table.effectiveFrom.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "platform_fees_created_by_fkey"
		}),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
	check("platform_fees_charged_to_check", sql`charged_to = ANY (ARRAY['provider'::text, 'customer'::text])`),
	check("platform_fees_check", sql`((kind = 'fixed'::text) AND (fixed_minor IS NOT NULL)) OR ((kind = 'percent'::text) AND (percent_bp IS NOT NULL))`),
	check("platform_fees_kind_check", sql`kind = ANY (ARRAY['fixed'::text, 'percent'::text])`),
]);

export const transportRates = pgTable("transport_rates", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	fromCityId: uuid("from_city_id").notNull(),
	toCityId: uuid("to_city_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceSedanMinor: bigint("price_sedan_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceSuvMinor: bigint("price_suv_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceAssessmentRoundtripMinor: bigint("price_assessment_roundtrip_minor", { mode: "number" }),
	vatInclusive: boolean("vat_inclusive").default(false).notNull(),
	active: boolean().default(true).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.fromCityId],
			foreignColumns: [cities.id],
			name: "transport_rates_from_city_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "transport_rates_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.toCityId],
			foreignColumns: [cities.id],
			name: "transport_rates_to_city_id_fkey"
		}),
	unique("transport_rates_tenant_id_from_city_id_to_city_id_key").on(table.tenantId, table.fromCityId, table.toCityId),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const approvalSteps = pgTable("approval_steps", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	requestId: uuid("request_id").notNull(),
	seq: smallint().notNull(),
	roleKey: text("role_key").notNull(),
	approverId: uuid("approver_id"),
	decision: approvalStatus().default('pending').notNull(),
	note: text(),
	decidedAt: timestamp("decided_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.approverId],
			foreignColumns: [users.id],
			name: "approval_steps_approver_id_fkey"
		}),
	foreignKey({
			columns: [table.requestId],
			foreignColumns: [approvalRequests.id],
			name: "approval_steps_request_id_fkey"
		}).onDelete("cascade"),
	unique("approval_steps_request_id_seq_key").on(table.requestId, table.seq),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM approval_requests x
  WHERE (x.id = approval_steps.request_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM approval_requests x
  WHERE (x.id = approval_steps.request_id)))`  }),
]);

export const bulkRows = pgTable("bulk_rows", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	batchId: uuid("batch_id").notNull(),
	rowNo: integer("row_no").notNull(),
	data: jsonb().notNull(),
	errors: text().array().default([]).notNull(),
	orderId: uuid("order_id"),
}, (table) => [
	foreignKey({
			columns: [table.batchId],
			foreignColumns: [bulkBatches.id],
			name: "bulk_rows_batch_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "bulk_rows_order_fk"
		}),
	unique("bulk_rows_batch_id_row_no_key").on(table.batchId, table.rowNo),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM bulk_batches x
  WHERE (x.id = bulk_rows.batch_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM bulk_batches x
  WHERE (x.id = bulk_rows.batch_id)))`  }),
]);

export const bulkBatches = pgTable("bulk_batches", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	title: text(),
	sourceFileId: uuid("source_file_id"),
	service: serviceKind().notNull(),
	rowsTotal: integer("rows_total").default(0).notNull(),
	rowsValid: integer("rows_valid").default(0).notNull(),
	status: text().default('validating').notNull(),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "bulk_batches_created_by_fkey"
		}),
	foreignKey({
			columns: [table.sourceFileId],
			foreignColumns: [files.id],
			name: "bulk_batches_source_file_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "bulk_batches_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("bulk_batches_status_check", sql`status = ANY (ARRAY['validating'::text, 'ready'::text, 'awaiting_approval'::text, 'submitted'::text, 'partially_failed'::text, 'done'::text, 'cancelled'::text])`),
]);

export const photos = pgTable("photos", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	vehicleId: uuid("vehicle_id").notNull(),
	orderId: uuid("order_id"),
	stopId: uuid("stop_id"),
	stage: photoStage().notNull(),
	angle: photoAngle().notNull(),
	fileId: uuid("file_id").notNull(),
	takenAt: timestamp("taken_at", { withTimezone: true, mode: 'string' }).notNull(),
	lat: doublePrecision(),
	lng: doublePrecision(),
	takenBy: uuid("taken_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("photos_order").using("btree", table.orderId.asc().nullsLast().op("uuid_ops")).where(sql`(order_id IS NOT NULL)`),
	index("photos_vehicle_stage").using("btree", table.vehicleId.asc().nullsLast().op("enum_ops"), table.stage.asc().nullsLast().op("uuid_ops"), table.takenAt.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.fileId],
			foreignColumns: [files.id],
			name: "photos_file_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "photos_order_id_fkey"
		}),
	foreignKey({
			columns: [table.stopId],
			foreignColumns: [transportStops.id],
			name: "photos_stop_id_fkey"
		}),
	foreignKey({
			columns: [table.takenBy],
			foreignColumns: [users.id],
			name: "photos_taken_by_fkey"
		}),
	foreignKey({
			columns: [table.vehicleId],
			foreignColumns: [vehicles.id],
			name: "photos_vehicle_id_fkey"
		}),
	pgPolicy("p_vehicle", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.id = photos.vehicle_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.id = photos.vehicle_id)))`  }),
]);

export const damageMarks = pgTable("damage_marks", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	vehicleId: uuid("vehicle_id").notNull(),
	orderId: uuid("order_id"),
	stage: photoStage().notNull(),
	zone: text().notNull(),
	kind: text().notNull(),
	severity: text(),
	photoId: uuid("photo_id"),
	note: text(),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "damage_marks_created_by_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "damage_marks_order_id_fkey"
		}),
	foreignKey({
			columns: [table.photoId],
			foreignColumns: [photos.id],
			name: "damage_marks_photo_id_fkey"
		}),
	foreignKey({
			columns: [table.vehicleId],
			foreignColumns: [vehicles.id],
			name: "damage_marks_vehicle_id_fkey"
		}),
	pgPolicy("p_vehicle", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.id = damage_marks.vehicle_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.id = damage_marks.vehicle_id)))`  }),
	check("damage_marks_kind_check", sql`kind = ANY (ARRAY['scratch'::text, 'dent'::text, 'crack'::text, 'missing'::text, 'other'::text])`),
	check("damage_marks_severity_check", sql`severity = ANY (ARRAY['minor'::text, 'moderate'::text, 'major'::text])`),
]);

export const driverInvites = pgTable("driver_invites", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: text().notNull(),
	phone: text().notNull(),
	nationalIdLast4: text("national_id_last4"),
	truckId: uuid("truck_id"),
	branchId: uuid("branch_id"),
	tokenHash: text("token_hash").notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	status: text().default('sent').notNull(),
	userId: uuid("user_id"),
	invitedBy: uuid("invited_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.branchId],
			foreignColumns: [branches.id],
			name: "driver_invites_branch_id_fkey"
		}),
	foreignKey({
			columns: [table.invitedBy],
			foreignColumns: [users.id],
			name: "driver_invites_invited_by_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "driver_invites_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.truckId],
			foreignColumns: [trucks.id],
			name: "driver_invites_truck_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "driver_invites_user_id_fkey"
		}),
	unique("driver_invites_token_hash_key").on(table.tokenHash),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("driver_invites_status_check", sql`status = ANY (ARRAY['sent'::text, 'accepted'::text, 'approved'::text, 'expired'::text, 'revoked'::text])`),
]);

export const bays = pgTable("bays", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	locationId: uuid("location_id").notNull(),
	code: text().notNull(),
	zone: text().notNull(),
	covered: boolean().default(true).notNull(),
	suits: bodyType().array().default([]).notNull(),
	status: text().default('free').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locations.id],
			name: "bays_location_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "bays_tenant_id_fkey"
		}),
	unique("bays_location_id_code_key").on(table.locationId, table.code),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("bays_status_check", sql`status = ANY (ARRAY['free'::text, 'occupied'::text, 'reserved'::text, 'out_temporarily'::text, 'maintenance'::text])`),
]);

export const assessmentJobs = pgTable("assessment_jobs", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tripOrderId: uuid("trip_order_id").notNull(),
	centreTenantId: uuid("centre_tenant_id"),
	centreLocationId: uuid("centre_location_id").notNull(),
	vehicleId: uuid("vehicle_id").notNull(),
	requestedByTenantId: uuid("requested_by_tenant_id"),
	status: text().default('expected').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalMinor: bigint("total_minor", { mode: "number" }),
	reportFileId: uuid("report_file_id"),
	assessorUserId: uuid("assessor_user_id"),
	arrivedAt: timestamp("arrived_at", { withTimezone: true, mode: 'string' }),
	submittedAt: timestamp("submitted_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.assessorUserId],
			foreignColumns: [users.id],
			name: "assessment_jobs_assessor_user_id_fkey"
		}),
	foreignKey({
			columns: [table.centreLocationId],
			foreignColumns: [locations.id],
			name: "assessment_jobs_centre_location_id_fkey"
		}),
	foreignKey({
			columns: [table.centreTenantId],
			foreignColumns: [tenants.id],
			name: "assessment_jobs_centre_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.reportFileId],
			foreignColumns: [files.id],
			name: "assessment_jobs_report_file_id_fkey"
		}),
	foreignKey({
			columns: [table.requestedByTenantId],
			foreignColumns: [tenants.id],
			name: "assessment_jobs_requested_by_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.tripOrderId],
			foreignColumns: [orders.id],
			name: "assessment_jobs_trip_order_id_fkey"
		}),
	foreignKey({
			columns: [table.vehicleId],
			foreignColumns: [vehicles.id],
			name: "assessment_jobs_vehicle_id_fkey"
		}),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((centre_tenant_id = app.current_tenant()) OR (requested_by_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = assessment_jobs.trip_order_id))))`, withCheck: sql`((centre_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = assessment_jobs.trip_order_id))))`  }),
	check("assessment_jobs_status_check", sql`status = ANY (ARRAY['expected'::text, 'arrived'::text, 'estimating'::text, 'submitted'::text, 'handed_back'::text, 'cancelled'::text])`),
]);

export const listingRequests = pgTable("listing_requests", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('AR'::text)`).notNull(),
	providerTenantId: uuid("provider_tenant_id").notNull(),
	source: text().notNull(),
	sellerUserId: uuid("seller_user_id"),
	sellerTenantId: uuid("seller_tenant_id"),
	vehicleId: uuid("vehicle_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	reserveMinor: bigint("reserve_minor", { mode: "number" }),
	km: integer(),
	conditionNote: text("condition_note"),
	needsTransport: boolean("needs_transport").default(false).notNull(),
	approvalStatus: approvalStatus("approval_status").default('not_required').notNull(),
	proposedEventId: uuid("proposed_event_id"),
	status: text().default('new').notNull(),
	declineReason: text("decline_reason"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.proposedEventId],
			foreignColumns: [auctionEvents.id],
			name: "listing_requests_event_fk"
		}),
	foreignKey({
			columns: [table.providerTenantId],
			foreignColumns: [tenants.id],
			name: "listing_requests_provider_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.sellerTenantId],
			foreignColumns: [tenants.id],
			name: "listing_requests_seller_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.sellerUserId],
			foreignColumns: [users.id],
			name: "listing_requests_seller_user_id_fkey"
		}),
	foreignKey({
			columns: [table.vehicleId],
			foreignColumns: [vehicles.id],
			name: "listing_requests_vehicle_id_fkey"
		}),
	unique("listing_requests_code_key").on(table.code),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((provider_tenant_id = app.current_tenant()) OR (seller_user_id = app.current_user_id()) OR (seller_tenant_id = app.current_tenant()))`, withCheck: sql`((provider_tenant_id = app.current_tenant()) OR (seller_user_id = app.current_user_id()) OR (seller_tenant_id = app.current_tenant()))`  }),
	check("listing_requests_check", sql`(seller_user_id IS NOT NULL) OR (seller_tenant_id IS NOT NULL)`),
	check("listing_requests_source_check", sql`source = ANY (ARRAY['individual_app'::text, 'company_consignment'::text, 'provider_stock'::text])`),
	check("listing_requests_status_check", sql`status = ANY (ARRAY['new'::text, 'inspection_booked'::text, 'need_more_photos'::text, 'accepted'::text, 'declined'::text, 'listed'::text, 'withdrawn'::text])`),
]);

export const sales = pgTable("sales", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	listingId: uuid("listing_id").notNull(),
	orderId: uuid("order_id"),
	winnerBidderId: uuid("winner_bidder_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hammerMinor: bigint("hammer_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	buyerCommissionMinor: bigint("buyer_commission_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sellerCommissionMinor: bigint("seller_commission_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	platformFeeMinor: bigint("platform_fee_minor", { mode: "number" }).notNull(),
	dueAt: timestamp("due_at", { withTimezone: true, mode: 'string' }),
	sellerDecisionDueAt: timestamp("seller_decision_due_at", { withTimezone: true, mode: 'string' }),
	stage: text().default('payment').notNull(),
	ownershipTransferId: uuid("ownership_transfer_id"),
	exitRequestId: uuid("exit_request_id"),
	transportOrderId: uuid("transport_order_id"),
	secondOfferBidderId: uuid("second_offer_bidder_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.exitRequestId],
			foreignColumns: [exitRequests.id],
			name: "sales_exit_request_id_fkey"
		}),
	foreignKey({
			columns: [table.listingId],
			foreignColumns: [listings.id],
			name: "sales_listing_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "sales_order_id_fkey"
		}),
	foreignKey({
			columns: [table.ownershipTransferId],
			foreignColumns: [ownershipTransfers.orderId],
			name: "sales_ot_fk"
		}),
	foreignKey({
			columns: [table.secondOfferBidderId],
			foreignColumns: [bidderProfiles.id],
			name: "sales_second_offer_bidder_id_fkey"
		}),
	foreignKey({
			columns: [table.transportOrderId],
			foreignColumns: [orders.id],
			name: "sales_transport_order_id_fkey"
		}),
	foreignKey({
			columns: [table.winnerBidderId],
			foreignColumns: [bidderProfiles.id],
			name: "sales_winner_bidder_id_fkey"
		}),
	unique("sales_listing_id_key").on(table.listingId),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((EXISTS ( SELECT 1
   FROM listings l
  WHERE (l.id = sales.listing_id))) OR app.bidder_is_mine(winner_bidder_id))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM listings l
  WHERE ((l.id = sales.listing_id) AND (l.tenant_id = app.current_tenant()))))`  }),
	check("sales_stage_check", sql`stage = ANY (ARRAY['seller_decision'::text, 'payment'::text, 'ownership'::text, 'delivery'::text, 'seller_payout'::text, 'done'::text, 'defaulted'::text, 'cancelled'::text])`),
]);

export const deposits = pgTable("deposits", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	bidderId: uuid("bidder_id").notNull(),
	auctionTenantId: uuid("auction_tenant_id").notNull(),
	eventId: uuid("event_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
	backing: text().notNull(),
	paymentId: uuid("payment_id"),
	status: text().default('held').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.auctionTenantId],
			foreignColumns: [tenants.id],
			name: "deposits_auction_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.bidderId],
			foreignColumns: [bidderProfiles.id],
			name: "deposits_bidder_id_fkey"
		}),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [auctionEvents.id],
			name: "deposits_event_id_fkey"
		}),
	foreignKey({
			columns: [table.paymentId],
			foreignColumns: [payments.id],
			name: "deposits_payment_fk"
		}),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((auction_tenant_id = app.current_tenant()) OR app.bidder_is_mine(bidder_id))`, withCheck: sql`app.bidder_is_mine(bidder_id)`  }),
	check("deposits_backing_check", sql`backing = ANY (ARRAY['payment'::text, 'credit_limit'::text])`),
	check("deposits_status_check", sql`status = ANY (ARRAY['held'::text, 'applied'::text, 'refunded'::text, 'forfeited'::text])`),
]);

export const ledgerAccounts = pgTable("ledger_accounts", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	ownerType: text("owner_type").notNull(),
	tenantId: uuid("tenant_id"),
	userId: uuid("user_id"),
	providerCustomerId: uuid("provider_customer_id"),
	kind: text().notNull(),
	currency: char({ length: 3 }).default('SAR').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("ledger_accounts_owner_kind").using("btree", sql`owner_type`, sql`user_id`, sql`kind`),
	foreignKey({
			columns: [table.providerCustomerId],
			foreignColumns: [providerCustomers.id],
			name: "ledger_accounts_provider_customer_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "ledger_accounts_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "ledger_accounts_user_id_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`(((owner_type = 'tenant'::text) AND (tenant_id = app.current_tenant())) OR ((owner_type = 'user'::text) AND (user_id = app.current_user_id())))` }),
	check("ledger_accounts_check", sql`((owner_type = 'platform'::text) AND (num_nonnulls(tenant_id, user_id, provider_customer_id) = 0)) OR ((owner_type = 'tenant'::text) AND (tenant_id IS NOT NULL)) OR ((owner_type = 'user'::text) AND (user_id IS NOT NULL)) OR ((owner_type = 'provider_customer'::text) AND (provider_customer_id IS NOT NULL))`),
	check("ledger_accounts_kind_check", sql`kind = ANY (ARRAY['wallet'::text, 'escrow'::text, 'receivable'::text, 'payable'::text, 'revenue'::text, 'vat_output'::text, 'vat_input'::text, 'claims_hold'::text, 'credit_receivable'::text, 'gateway_clearing'::text, 'refunds_payable'::text, 'deposits_held'::text, 'bank'::text])`),
	check("ledger_accounts_owner_type_check", sql`owner_type = ANY (ARRAY['platform'::text, 'tenant'::text, 'user'::text, 'provider_customer'::text])`),
]);

export const invoices = pgTable("invoices", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('IN'::text)`).notNull(),
	kind: invoiceKind().notNull(),
	issuerTenantId: uuid("issuer_tenant_id"),
	buyerTenantId: uuid("buyer_tenant_id"),
	buyerUserId: uuid("buyer_user_id"),
	buyerCustomerId: uuid("buyer_customer_id"),
	buyerName: text("buyer_name").notNull(),
	buyerVatNumber: text("buyer_vat_number"),
	buyerAddress: text("buyer_address"),
	orderId: uuid("order_id"),
	periodStart: date("period_start"),
	periodEnd: date("period_end"),
	issuedAt: timestamp("issued_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	supplyDate: date("supply_date"),
	dueDate: date("due_date"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	subtotalMinor: bigint("subtotal_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	vatMinor: bigint("vat_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalMinor: bigint("total_minor", { mode: "number" }).notNull(),
	creditedInvoiceId: uuid("credited_invoice_id"),
	costCentreId: uuid("cost_centre_id"),
	status: text().default('issued').notNull(),
	zatcaStatus: zatcaStatus("zatca_status").default('queued').notNull(),
	zatcaUuid: uuid("zatca_uuid").defaultRandom().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	zatcaIcv: bigint("zatca_icv", { mode: "number" }),
	zatcaPih: text("zatca_pih"),
	zatcaHash: text("zatca_hash"),
	zatcaQr: text("zatca_qr"),
	pdfFileId: uuid("pdf_file_id"),
	xmlFileId: uuid("xml_file_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("invoices_buyer_tenant").using("btree", table.buyerTenantId.asc().nullsLast().op("timestamptz_ops"), table.issuedAt.desc().nullsFirst().op("timestamptz_ops")),
	index("invoices_issuer").using("btree", table.issuerTenantId.asc().nullsLast().op("timestamptz_ops"), table.issuedAt.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.buyerCustomerId],
			foreignColumns: [providerCustomers.id],
			name: "invoices_buyer_customer_id_fkey"
		}),
	foreignKey({
			columns: [table.buyerTenantId],
			foreignColumns: [tenants.id],
			name: "invoices_buyer_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.buyerUserId],
			foreignColumns: [users.id],
			name: "invoices_buyer_user_id_fkey"
		}),
	foreignKey({
			columns: [table.costCentreId],
			foreignColumns: [costCentres.id],
			name: "invoices_cost_centre_id_fkey"
		}),
	foreignKey({
			columns: [table.creditedInvoiceId],
			foreignColumns: [table.id],
			name: "invoices_credited_invoice_id_fkey"
		}),
	foreignKey({
			columns: [table.issuerTenantId],
			foreignColumns: [tenants.id],
			name: "invoices_issuer_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "invoices_order_id_fkey"
		}),
	foreignKey({
			columns: [table.pdfFileId],
			foreignColumns: [files.id],
			name: "invoices_pdf_file_id_fkey"
		}),
	foreignKey({
			columns: [table.xmlFileId],
			foreignColumns: [files.id],
			name: "invoices_xml_file_id_fkey"
		}),
	unique("invoices_code_key").on(table.code),
	pgPolicy("p_party", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`((issuer_tenant_id = app.current_tenant()) OR (buyer_tenant_id = app.current_tenant()) OR (buyer_user_id = app.current_user_id()))` }),
	check("invoices_check", sql`total_minor = (subtotal_minor + vat_minor)`),
	check("invoices_check1", sql`(kind <> 'credit_note'::invoice_kind) OR (credited_invoice_id IS NOT NULL)`),
	check("invoices_status_check", sql`status = ANY (ARRAY['draft'::text, 'issued'::text, 'paid'::text, 'partially_paid'::text, 'overdue'::text, 'void'::text])`),
]);

export const orderStatusHistory = pgTable("order_status_history", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "order_status_history_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	orderId: uuid("order_id").notNull(),
	fromStatus: orderStatus("from_status"),
	toStatus: orderStatus("to_status").notNull(),
	actorUserId: uuid("actor_user_id"),
	note: text(),
	at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("order_status_history_order").using("btree", table.orderId.asc().nullsLast().op("timestamptz_ops"), table.at.asc().nullsLast().op("timestamptz_ops")),
	foreignKey({
			columns: [table.actorUserId],
			foreignColumns: [users.id],
			name: "order_status_history_actor_user_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "order_status_history_order_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = order_status_history.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = order_status_history.order_id)))`  }),
]);

export const platformStaff = pgTable("platform_staff", {
	userId: uuid("user_id").primaryKey().notNull(),
	roleId: uuid("role_id").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.roleId],
			foreignColumns: [roles.id],
			name: "platform_staff_role_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "platform_staff_user_id_fkey"
		}),
]);

export const tenants = pgTable("tenants", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().notNull(),
	type: tenantType().notNull(),
	name: text().notNull(),
	legalName: text("legal_name"),
	crNumber: text("cr_number"),
	crVerifiedAt: timestamp("cr_verified_at", { withTimezone: true, mode: 'string' }),
	vatNumber: text("vat_number"),
	nationalAddress: text("national_address"),
	nationalAddressCode: text("national_address_code"),
	cityId: uuid("city_id"),
	status: tenantStatus().default('pending').notNull(),
	feeModel: feeModel("fee_model"),
	planId: uuid("plan_id"),
	// TODO: failed to parse database type 'bytea'
	ibanEnc: bytea("iban_enc"),
	ibanLast4: text("iban_last4"),
	logoFileId: uuid("logo_file_id"),
	settings: jsonb().default({}).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("tenants_cr_unique").using("btree", table.crNumber.asc().nullsLast().op("text_ops")).where(sql`(cr_number IS NOT NULL)`),
	foreignKey({
			columns: [table.cityId],
			foreignColumns: [cities.id],
			name: "tenants_city_id_fkey"
		}),
	foreignKey({
			columns: [table.logoFileId],
			foreignColumns: [files.id],
			name: "tenants_logo_fk"
		}),
	foreignKey({
			columns: [table.planId],
			foreignColumns: [plans.id],
			name: "tenants_plan_id_fkey"
		}),
	unique("tenants_code_key").on(table.code),
	pgPolicy("p_update", { as: "permissive", for: "update", to: ["caraj_app"], using: sql`(id = app.current_tenant())`, withCheck: sql`(id = app.current_tenant())`  }),
	pgPolicy("p_self", { as: "permissive", for: "select", to: ["caraj_app"] }),
	check("tenants_code_prefix", sql`((type = 'company'::tenant_type) AND (code ~~ 'CO%'::text)) OR ((type = 'provider'::tenant_type) AND (code ~~ 'PV%'::text))`),
	check("tenants_fee_model_provider", sql`(type = 'provider'::tenant_type) OR (fee_model IS NULL)`),
]);

export const roles = pgTable("roles", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	scope: roleScope().notNull(),
	tenantId: uuid("tenant_id"),
	key: text().notNull(),
	nameAr: text("name_ar").notNull(),
	isSystem: boolean("is_system").default(false).notNull(),
	mfaRequired: boolean("mfa_required").default(false).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("roles_key_unique").using("btree", sql`COALESCE(tenant_id`, sql`key`),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "roles_tenant_id_fkey"
		}),
	pgPolicy("p_write", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"] }),
	check("roles_check", sql`((scope = 'platform'::role_scope) AND (tenant_id IS NULL)) OR (scope = 'tenant'::role_scope)`),
]);

export const branches = pgTable("branches", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: text().notNull(),
	cityId: uuid("city_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.cityId],
			foreignColumns: [cities.id],
			name: "branches_city_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "branches_tenant_id_fkey"
		}),
	unique("branches_tenant_id_name_key").on(table.tenantId, table.name),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const sessions = pgTable("sessions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	deviceId: uuid("device_id"),
	activeTenantId: uuid("active_tenant_id"),
	refreshTokenHash: text("refresh_token_hash").notNull(),
	ip: inet(),
	userAgent: text("user_agent"),
	cityGuess: text("city_guess"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	lastSeenAt: timestamp("last_seen_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	revokedAt: timestamp("revoked_at", { withTimezone: true, mode: 'string' }),
	impersonationSessionId: uuid("impersonation_session_id"),
}, (table) => [
	index("sessions_user_active").using("btree", table.userId.asc().nullsLast().op("uuid_ops")).where(sql`(revoked_at IS NULL)`),
	foreignKey({
			columns: [table.activeTenantId],
			foreignColumns: [tenants.id],
			name: "sessions_active_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.deviceId],
			foreignColumns: [devices.id],
			name: "sessions_device_id_fkey"
		}),
	foreignKey({
			columns: [table.impersonationSessionId],
			foreignColumns: [impersonationSessions.id],
			name: "sessions_impersonation_fk"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "sessions_user_id_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(user_id = app.current_user_id())`, withCheck: sql`(user_id = app.current_user_id())`  }),
]);

export const otpChallenges = pgTable("otp_challenges", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	phone: text().notNull(),
	purpose: otpPurpose().notNull(),
	userId: uuid("user_id"),
	refType: text("ref_type"),
	refId: uuid("ref_id"),
	gatewayRef: text("gateway_ref"),
	codeHash: text("code_hash"),
	attempts: smallint().default(0).notNull(),
	maxAttempts: smallint("max_attempts").default(5).notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	verifiedAt: timestamp("verified_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("otp_phone_recent").using("btree", table.phone.asc().nullsLast().op("enum_ops"), table.purpose.asc().nullsLast().op("enum_ops"), table.createdAt.desc().nullsFirst().op("text_ops")),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "otp_challenges_user_id_fkey"
		}),
]);

export const passwordResets = pgTable("password_resets", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	tokenHash: text("token_hash").notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	usedAt: timestamp("used_at", { withTimezone: true, mode: 'string' }),
	requestedIp: inet("requested_ip"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "password_resets_user_id_fkey"
		}),
	unique("password_resets_token_hash_key").on(table.tokenHash),
]);

export const memberships = pgTable("memberships", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	userId: uuid("user_id").notNull(),
	roleId: uuid("role_id").notNull(),
	branchId: uuid("branch_id"),
	title: text(),
	status: text().default('active').notNull(),
	invitedBy: uuid("invited_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.branchId],
			foreignColumns: [branches.id],
			name: "memberships_branch_id_fkey"
		}),
	foreignKey({
			columns: [table.invitedBy],
			foreignColumns: [users.id],
			name: "memberships_invited_by_fkey"
		}),
	foreignKey({
			columns: [table.roleId],
			foreignColumns: [roles.id],
			name: "memberships_role_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "memberships_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "memberships_user_id_fkey"
		}),
	unique("memberships_tenant_id_user_id_key").on(table.tenantId, table.userId),
	pgPolicy("p_own", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`(user_id = app.current_user_id())` }),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"] }),
	check("memberships_status_check", sql`status = ANY (ARRAY['invited'::text, 'active'::text, 'suspended'::text, 'removed'::text])`),
]);

export const apiKeys = pgTable("api_keys", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: text().notNull(),
	prefix: text().notNull(),
	keyHash: text("key_hash").notNull(),
	last4: text().notNull(),
	scopes: text().array().default([]).notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }),
	graceUntil: timestamp("grace_until", { withTimezone: true, mode: 'string' }),
	rotatedFrom: uuid("rotated_from"),
	revokedAt: timestamp("revoked_at", { withTimezone: true, mode: 'string' }),
	lastUsedAt: timestamp("last_used_at", { withTimezone: true, mode: 'string' }),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "api_keys_created_by_fkey"
		}),
	foreignKey({
			columns: [table.rotatedFrom],
			foreignColumns: [table.id],
			name: "api_keys_rotated_from_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "api_keys_tenant_id_fkey"
		}),
	unique("api_keys_key_hash_key").on(table.keyHash),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const files = pgTable("files", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	ownerUserId: uuid("owner_user_id"),
	bucket: text().notNull(),
	objectKey: text("object_key").notNull(),
	kind: text().notNull(),
	contentType: text("content_type").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sizeBytes: bigint("size_bytes", { mode: "number" }),
	sha256: text(),
	width: integer(),
	height: integer(),
	status: fileStatus().default('pending').notNull(),
	variants: jsonb().default({}).notNull(),
	takenAt: timestamp("taken_at", { withTimezone: true, mode: 'string' }),
	lat: doublePrecision(),
	lng: doublePrecision(),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp("deleted_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("files_tenant").using("btree", table.tenantId.asc().nullsLast().op("uuid_ops"), table.createdAt.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "files_created_by_fkey"
		}),
	foreignKey({
			columns: [table.ownerUserId],
			foreignColumns: [users.id],
			name: "files_owner_user_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "files_tenant_id_fkey"
		}),
	unique("files_bucket_object_key_key").on(table.bucket, table.objectKey),
	pgPolicy("p_via_parent", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`((EXISTS ( SELECT 1
   FROM photos p
  WHERE (p.file_id = files.id))) OR (EXISTS ( SELECT 1
   FROM invoices i
  WHERE ((i.pdf_file_id = files.id) OR (i.xml_file_id = files.id)))) OR (EXISTS ( SELECT 1
   FROM handover_certificates h
  WHERE (h.pdf_file_id = files.id))) OR (EXISTS ( SELECT 1
   FROM claim_evidence e
  WHERE (e.file_id = files.id))) OR (EXISTS ( SELECT 1
   FROM vehicles v
  WHERE (v.cover_file_id = files.id))))` }),
	pgPolicy("p_owner", { as: "permissive", for: "all", to: ["caraj_app"] }),
	check("files_bucket_check", sql`bucket = ANY (ARRAY['caraj-private'::text, 'caraj-public'::text, 'caraj-documents'::text])`),
]);

export const storageRates = pgTable("storage_rates", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	locationId: uuid("location_id"),
	bodyType: bodyType("body_type").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceDayMinor: bigint("price_day_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceMonthMinor: bigint("price_month_minor", { mode: "number" }).notNull(),
	vatInclusive: boolean("vat_inclusive").default(false).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locations.id],
			name: "storage_rates_location_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "storage_rates_tenant_id_fkey"
		}),
	unique("storage_rates_tenant_id_location_id_body_type_key").on(table.tenantId, table.locationId, table.bodyType),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const storagePackages = pgTable("storage_packages", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: text().notNull(),
	features: text().array().default([]).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceDayMinor: bigint("price_day_minor", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceMonthMinor: bigint("price_month_minor", { mode: "number" }).notNull(),
	active: boolean().default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "storage_packages_tenant_id_fkey"
		}),
	pgPolicy("p_public_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`active` }),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"] }),
]);

export const orderOffers = pgTable("order_offers", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	providerTenantId: uuid("provider_tenant_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceMinor: bigint("price_minor", { mode: "number" }).notNull(),
	etaMinutes: integer("eta_minutes"),
	status: text().default('offered').notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	respondedAt: timestamp("responded_at", { withTimezone: true, mode: 'string' }),
	respondedBy: uuid("responded_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("order_offers_open").using("btree", table.providerTenantId.asc().nullsLast().op("timestamptz_ops"), table.expiresAt.asc().nullsLast().op("timestamptz_ops")).where(sql`(status = 'offered'::text)`),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "order_offers_order_id_fkey"
		}),
	foreignKey({
			columns: [table.providerTenantId],
			foreignColumns: [tenants.id],
			name: "order_offers_provider_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.respondedBy],
			foreignColumns: [users.id],
			name: "order_offers_responded_by_fkey"
		}),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((provider_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = order_offers.order_id))))`, withCheck: sql`((provider_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = order_offers.order_id))))`  }),
	check("order_offers_status_check", sql`status = ANY (ARRAY['offered'::text, 'accepted'::text, 'declined'::text, 'expired'::text, 'withdrawn'::text])`),
]);

export const cities = pgTable("cities", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	nameAr: text("name_ar").notNull(),
	nameEn: text("name_en"),
	regionAr: text("region_ar").notNull(),
	lat: doublePrecision(),
	lng: doublePrecision(),
	active: boolean().default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("cities_name_ar_key").on(table.nameAr),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const plans = pgTable("plans", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	key: text().notNull(),
	nameAr: text("name_ar").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	listPriceMinor: bigint("list_price_minor", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	perOrderFeeMinor: bigint("per_order_fee_minor", { mode: "number" }),
	billingPeriod: text("billing_period").default('monthly').notNull(),
	active: boolean().default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("plans_key_key").on(table.key),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
	check("plans_billing_period_check", sql`billing_period = ANY (ARRAY['monthly'::text, 'contract'::text])`),
]);

export const permissions = pgTable("permissions", {
	key: text().primaryKey().notNull(),
	nameAr: text("name_ar").notNull(),
	scope: roleScope().default('tenant').notNull(),
}, (table) => [
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const legalDocuments = pgTable("legal_documents", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	kind: text().notNull(),
	version: text().notNull(),
	effectiveFrom: date("effective_from").notNull(),
	bodyMd: text("body_md").notNull(),
	publishedAt: timestamp("published_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	unique("legal_documents_kind_version_key").on(table.kind, table.version),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
	check("legal_documents_kind_check", sql`kind = ANY (ARRAY['terms'::text, 'privacy'::text, 'refunds'::text, 'auction_terms'::text, 'provider_agreement'::text, 'driver_terms'::text])`),
]);

export const notificationTemplates = pgTable("notification_templates", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	event: text().notNull(),
	channel: channel().notNull(),
	locale: text().default('ar').notNull(),
	subject: text(),
	body: text().notNull(),
	emailComponent: text("email_component"),
	mandatory: boolean().default(false).notNull(),
	active: boolean().default(true).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("notification_templates_event_channel_locale_key").on(table.event, table.channel, table.locale),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const quotes = pgTable("quotes", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	requestedBy: uuid("requested_by"),
	clientTenantId: uuid("client_tenant_id"),
	providerTenantId: uuid("provider_tenant_id").notNull(),
	service: serviceKind().notNull(),
	input: jsonb().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceMinor: bigint("price_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	vatMinor: bigint("vat_minor", { mode: "number" }).notNull(),
	etaMinutes: integer("eta_minutes"),
	distanceM: integer("distance_m"),
	validUntil: timestamp("valid_until", { withTimezone: true, mode: 'string' }).notNull(),
	orderId: uuid("order_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.clientTenantId],
			foreignColumns: [tenants.id],
			name: "quotes_client_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "quotes_order_id_fkey"
		}),
	foreignKey({
			columns: [table.providerTenantId],
			foreignColumns: [tenants.id],
			name: "quotes_provider_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.requestedBy],
			foreignColumns: [users.id],
			name: "quotes_requested_by_fkey"
		}),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((requested_by = app.current_user_id()) OR (client_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()))`, withCheck: sql`((requested_by = app.current_user_id()) OR (client_tenant_id = app.current_tenant()))`  }),
]);

export const orders = pgTable("orders", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().notNull(),
	service: serviceKind().notNull(),
	source: orderSource().default('web').notNull(),
	customerKind: customerKind("customer_kind").notNull(),
	clientTenantId: uuid("client_tenant_id"),
	customerUserId: uuid("customer_user_id"),
	providerCustomerId: uuid("provider_customer_id"),
	providerTenantId: uuid("provider_tenant_id").notNull(),
	vehicleId: uuid("vehicle_id").notNull(),
	createdByProvider: boolean("created_by_provider").default(false).notNull(),
	customerConfirmation: customerConfirmation("customer_confirmation").default('not_required').notNull(),
	approvalStatus: approvalStatus("approval_status").default('not_required').notNull(),
	costCentreId: uuid("cost_centre_id"),
	bulkBatchId: uuid("bulk_batch_id"),
	status: orderStatus().default('draft').notNull(),
	paymentMode: paymentMode("payment_mode").default('escrow').notNull(),
	currency: char({ length: 3 }).default('SAR').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceMinor: bigint("price_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	addonsMinor: bigint("addons_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	discountMinor: bigint("discount_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	vatMinor: bigint("vat_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalMinor: bigint("total_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	platformFeeMinor: bigint("platform_fee_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	platformFeeVatMinor: bigint("platform_fee_vat_minor", { mode: "number" }).default(0).notNull(),
	priceOverrideReason: text("price_override_reason"),
	customerNameSnapshot: text("customer_name_snapshot"),
	customerPhoneMasked: text("customer_phone_masked"),
	cancelReason: text("cancel_reason"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cancelFeeMinor: bigint("cancel_fee_minor", { mode: "number" }),
	cancelledAt: timestamp("cancelled_at", { withTimezone: true, mode: 'string' }),
	scheduledAt: timestamp("scheduled_at", { withTimezone: true, mode: 'string' }),
	completedAt: timestamp("completed_at", { withTimezone: true, mode: 'string' }),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("orders_client").using("btree", table.clientTenantId.asc().nullsLast().op("enum_ops"), table.status.asc().nullsLast().op("timestamptz_ops"), table.createdAt.desc().nullsFirst().op("timestamptz_ops")).where(sql`(client_tenant_id IS NOT NULL)`),
	index("orders_customer").using("btree", table.customerUserId.asc().nullsLast().op("timestamptz_ops"), table.createdAt.desc().nullsFirst().op("uuid_ops")).where(sql`(customer_user_id IS NOT NULL)`),
	index("orders_provider").using("btree", table.providerTenantId.asc().nullsLast().op("enum_ops"), table.status.asc().nullsLast().op("enum_ops"), table.createdAt.desc().nullsFirst().op("timestamptz_ops")),
	index("orders_vehicle").using("btree", table.vehicleId.asc().nullsLast().op("uuid_ops"), table.createdAt.desc().nullsFirst().op("uuid_ops")),
	foreignKey({
			columns: [table.bulkBatchId],
			foreignColumns: [bulkBatches.id],
			name: "orders_bulk_batch_id_fkey"
		}),
	foreignKey({
			columns: [table.clientTenantId],
			foreignColumns: [tenants.id],
			name: "orders_client_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.costCentreId],
			foreignColumns: [costCentres.id],
			name: "orders_cost_centre_id_fkey"
		}),
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "orders_created_by_fkey"
		}),
	foreignKey({
			columns: [table.customerUserId],
			foreignColumns: [users.id],
			name: "orders_customer_user_id_fkey"
		}),
	foreignKey({
			columns: [table.providerCustomerId],
			foreignColumns: [providerCustomers.id],
			name: "orders_provider_customer_id_fkey"
		}),
	foreignKey({
			columns: [table.providerTenantId],
			foreignColumns: [tenants.id],
			name: "orders_provider_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.vehicleId],
			foreignColumns: [vehicles.id],
			name: "orders_vehicle_id_fkey"
		}),
	unique("orders_code_key").on(table.code),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((client_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()) OR (customer_user_id = app.current_user_id()) OR (EXISTS ( SELECT 1
   FROM provider_customers c
  WHERE ((c.id = orders.provider_customer_id) AND (c.linked_user_id = app.current_user_id())))))`, withCheck: sql`((client_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()) OR (customer_user_id = app.current_user_id()))`  }),
	check("orders_check", sql`total_minor = (((price_minor + addons_minor) - discount_minor) + vat_minor)`),
	check("orders_check1", sql`((customer_kind = 'company'::customer_kind) AND (client_tenant_id IS NOT NULL)) OR ((customer_kind = 'individual'::customer_kind) AND (customer_user_id IS NOT NULL)) OR ((customer_kind = 'external'::customer_kind) AND (provider_customer_id IS NOT NULL))`),
	check("orders_check2", sql`((service = 'transport'::service_kind) AND (code ~~ 'TR%'::text)) OR ((service = 'storage'::service_kind) AND (code ~~ 'ST%'::text)) OR ((service = 'auction'::service_kind) AND (code ~~ 'AU%'::text)) OR ((service = 'ownership'::service_kind) AND (code ~~ 'OT%'::text)) OR ((service = 'assessment'::service_kind) AND (code ~~ 'TR%'::text))`),
]);

export const trucks = pgTable("trucks", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	plateLetters: text("plate_letters").notNull(),
	plateDigits: text("plate_digits").notNull(),
	kind: text().notNull(),
	capacity: smallint().default(1).notNull(),
	suits: bodyType().array().default([]).notNull(),
	branchId: uuid("branch_id"),
	status: text().default('available').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.branchId],
			foreignColumns: [branches.id],
			name: "trucks_branch_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "trucks_tenant_id_fkey"
		}),
	unique("trucks_tenant_id_plate_letters_plate_digits_key").on(table.tenantId, table.plateLetters, table.plateDigits),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("trucks_kind_check", sql`kind = ANY (ARRAY['flatbed'::text, 'hydraulic_flatbed'::text, 'enclosed_flatbed'::text, 'carrier_8'::text])`),
	check("trucks_status_check", sql`status = ANY (ARRAY['available'::text, 'on_task'::text, 'maintenance'::text, 'inactive'::text])`),
]);

export const transportOrders = pgTable("transport_orders", {
	orderId: uuid("order_id").primaryKey().notNull(),
	vehicleCondition: text("vehicle_condition").default('runs').notNull(),
	truckKind: text("truck_kind"),
	windowStart: timestamp("window_start", { withTimezone: true, mode: 'string' }),
	windowEnd: timestamp("window_end", { withTimezone: true, mode: 'string' }),
	isAssessmentTrip: boolean("is_assessment_trip").default(false).notNull(),
	insuranceAddon: boolean("insurance_addon").default(false).notNull(),
	notes: text(),
}, (table) => [
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "transport_orders_order_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_orders.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_orders.order_id)))`  }),
	check("transport_orders_truck_kind_check", sql`truck_kind = ANY (ARRAY['flatbed'::text, 'hydraulic_flatbed'::text, 'enclosed_flatbed'::text, 'carrier_8'::text])`),
	check("transport_orders_vehicle_condition_check", sql`vehicle_condition = ANY (ARRAY['runs'::text, 'not_running'::text])`),
]);

export const transportStops = pgTable("transport_stops", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	seq: smallint().notNull(),
	role: text().notNull(),
	kind: text().notNull(),
	locationId: uuid("location_id"),
	address: text(),
	lat: doublePrecision().notNull(),
	lng: doublePrecision().notNull(),
	contactName: text("contact_name"),
	contactPhone: text("contact_phone"),
	otpRequired: boolean("otp_required").default(false).notNull(),
	arrivedAt: timestamp("arrived_at", { withTimezone: true, mode: 'string' }),
	departedAt: timestamp("departed_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locations.id],
			name: "transport_stops_location_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "transport_stops_order_id_fkey"
		}),
	unique("transport_stops_order_id_seq_key").on(table.orderId, table.seq),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_stops.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_stops.order_id)))`  }),
	check("transport_stops_kind_check", sql`kind = ANY (ARRAY['warehouse'::text, 'assessment_centre'::text, 'workshop'::text, 'other'::text, 'map'::text, 'address'::text])`),
	check("transport_stops_role_check", sql`role = ANY (ARRAY['pickup'::text, 'stop'::text, 'final'::text])`),
]);

export const transportAssignments = pgTable("transport_assignments", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	driverUserId: uuid("driver_user_id").notNull(),
	truckId: uuid("truck_id"),
	assignedBy: uuid("assigned_by"),
	assignedAt: timestamp("assigned_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	releasedAt: timestamp("released_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	uniqueIndex("transport_assignments_active").using("btree", table.orderId.asc().nullsLast().op("uuid_ops")).where(sql`(released_at IS NULL)`),
	foreignKey({
			columns: [table.assignedBy],
			foreignColumns: [users.id],
			name: "transport_assignments_assigned_by_fkey"
		}),
	foreignKey({
			columns: [table.driverUserId],
			foreignColumns: [users.id],
			name: "transport_assignments_driver_user_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "transport_assignments_order_id_fkey"
		}),
	foreignKey({
			columns: [table.truckId],
			foreignColumns: [trucks.id],
			name: "transport_assignments_truck_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_assignments.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = transport_assignments.order_id)))`  }),
]);

export const assessmentLines = pgTable("assessment_lines", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	jobId: uuid("job_id").notNull(),
	zone: text(),
	part: text().notNull(),
	action: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	partsMinor: bigint("parts_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	labourMinor: bigint("labour_minor", { mode: "number" }).default(0).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.jobId],
			foreignColumns: [assessmentJobs.id],
			name: "assessment_lines_job_id_fkey"
		}).onDelete("cascade"),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM assessment_jobs x
  WHERE (x.id = assessment_lines.job_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM assessment_jobs x
  WHERE (x.id = assessment_lines.job_id)))`  }),
	check("assessment_lines_action_check", sql`action = ANY (ARRAY['repair'::text, 'replace'::text, 'paint'::text, 'inspect'::text])`),
]);

export const storageOrders = pgTable("storage_orders", {
	orderId: uuid("order_id").primaryKey().notNull(),
	warehouseLocationId: uuid("warehouse_location_id").notNull(),
	packageId: uuid("package_id"),
	unit: text().notNull(),
	qty: integer().notNull(),
	startDate: date("start_date").notNull(),
	endDate: date("end_date"),
	autoRenew: boolean("auto_renew").default(false).notNull(),
	renewPaymentMethodId: uuid("renew_payment_method_id"),
	bayId: uuid("bay_id"),
	pickupNeeded: boolean("pickup_needed").default(false).notNull(),
	linkedTransportOrderId: uuid("linked_transport_order_id"),
}, (table) => [
	uniqueIndex("bays_one_active_storage").using("btree", table.bayId.asc().nullsLast().op("uuid_ops")).where(sql`((bay_id IS NOT NULL) AND (end_date IS NULL))`),
	foreignKey({
			columns: [table.bayId],
			foreignColumns: [bays.id],
			name: "storage_orders_bay_id_fkey"
		}),
	foreignKey({
			columns: [table.linkedTransportOrderId],
			foreignColumns: [orders.id],
			name: "storage_orders_linked_transport_order_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "storage_orders_order_id_fkey"
		}),
	foreignKey({
			columns: [table.packageId],
			foreignColumns: [storagePackages.id],
			name: "storage_orders_package_id_fkey"
		}),
	foreignKey({
			columns: [table.renewPaymentMethodId],
			foreignColumns: [paymentMethods.id],
			name: "storage_orders_pm_fk"
		}),
	foreignKey({
			columns: [table.warehouseLocationId],
			foreignColumns: [locations.id],
			name: "storage_orders_warehouse_location_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = storage_orders.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = storage_orders.order_id)))`  }),
	check("storage_orders_qty_check", sql`qty > 0`),
	check("storage_orders_unit_check", sql`unit = ANY (ARRAY['day'::text, 'month'::text])`),
]);

export const auctionEvents = pgTable("auction_events", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	title: text().notNull(),
	format: text().default('timed_staggered').notNull(),
	visibility: text().default('both').notNull(),
	inspectionRequired: boolean("inspection_required").default(true).notNull(),
	startsAt: timestamp("starts_at", { withTimezone: true, mode: 'string' }).notNull(),
	endsAt: timestamp("ends_at", { withTimezone: true, mode: 'string' }).notNull(),
	closeIntervalSec: integer("close_interval_sec").default(60).notNull(),
	antiSnipeSec: integer("anti_snipe_sec").default(120).notNull(),
	status: text().default('draft').notNull(),
	suspendedReason: text("suspended_reason"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "auction_events_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("auction_events_check", sql`ends_at > starts_at`),
	check("auction_events_format_check", sql`format = ANY (ARRAY['timed_staggered'::text, 'live_hybrid'::text])`),
	check("auction_events_status_check", sql`status = ANY (ARRAY['draft'::text, 'scheduled'::text, 'live'::text, 'paused'::text, 'closed'::text, 'suspended'::text, 'cancelled'::text])`),
	check("auction_events_visibility_check", sql`visibility = ANY (ARRAY['individuals'::text, 'companies'::text, 'both'::text])`),
]);

export const auctionSettings = pgTable("auction_settings", {
	tenantId: uuid("tenant_id").primaryKey().notNull(),
	buyerCommissionBp: integer("buyer_commission_bp").default(250).notNull(),
	sellerCommissionBp: integer("seller_commission_bp").default(250).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	depositIndividualMinor: bigint("deposit_individual_minor", { mode: "number" }).default(500000).notNull(),
	depositCapMultiplier: integer("deposit_cap_multiplier").default(50).notNull(),
	paymentWindowHours: integer("payment_window_hours").default(48).notNull(),
	sellerDecisionHours: integer("seller_decision_hours").default(24).notNull(),
	antiSnipeSec: integer("anti_snipe_sec").default(120).notNull(),
	closeIntervalSec: integer("close_interval_sec").default(60).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	adminFeeMinor: bigint("admin_fee_minor", { mode: "number" }).default(0).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "auction_settings_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const intakeInspections = pgTable("intake_inspections", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	vinMatched: boolean("vin_matched").notNull(),
	plateMatched: boolean("plate_matched").notNull(),
	odometerKm: integer("odometer_km"),
	fuelLevel: smallint("fuel_level"),
	checklist: jsonb().notNull(),
	bayId: uuid("bay_id").notNull(),
	inspectedBy: uuid("inspected_by").notNull(),
	inspectedAt: timestamp("inspected_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	customerAck: boolean("customer_ack").default(false).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.bayId],
			foreignColumns: [bays.id],
			name: "intake_inspections_bay_id_fkey"
		}),
	foreignKey({
			columns: [table.inspectedBy],
			foreignColumns: [users.id],
			name: "intake_inspections_inspected_by_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "intake_inspections_order_id_fkey"
		}),
	unique("intake_inspections_order_id_key").on(table.orderId),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = intake_inspections.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = intake_inspections.order_id)))`  }),
	check("intake_inspections_fuel_level_check", sql`(fuel_level >= 0) AND (fuel_level <= 100)`),
]);

export const exitRequests = pgTable("exit_requests", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	type: text().notNull(),
	reason: text().notNull(),
	linkedOrderId: uuid("linked_order_id"),
	recipientName: text("recipient_name"),
	recipientPhone: text("recipient_phone"),
	scheduledAt: timestamp("scheduled_at", { withTimezone: true, mode: 'string' }),
	status: text().default('requested').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountDueMinor: bigint("amount_due_minor", { mode: "number" }).default(0).notNull(),
	handoverId: uuid("handover_id"),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "exit_requests_created_by_fkey"
		}),
	foreignKey({
			columns: [table.handoverId],
			foreignColumns: [handovers.id],
			name: "exit_requests_handover_id_fkey"
		}),
	foreignKey({
			columns: [table.linkedOrderId],
			foreignColumns: [orders.id],
			name: "exit_requests_linked_order_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "exit_requests_order_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = exit_requests.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = exit_requests.order_id)))`  }),
	check("exit_requests_reason_check", sql`reason = ANY (ARRAY['assessment'::text, 'auction_sale'::text, 'owner_request'::text, 'package_end'::text, 'trip'::text, 'maintenance'::text])`),
	check("exit_requests_status_check", sql`status = ANY (ARRAY['requested'::text, 'prepared'::text, 'handed_over'::text, 'exited'::text, 'returned'::text, 'cancelled'::text])`),
	check("exit_requests_type_check", sql`type = ANY (ARRAY['temporary'::text, 'permanent'::text])`),
]);

export const bidRetractions = pgTable("bid_retractions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	bidId: bigint("bid_id", { mode: "number" }).notNull(),
	byUserId: uuid("by_user_id").notNull(),
	reason: text().notNull(),
	at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.bidId],
			foreignColumns: [bids.id],
			name: "bid_retractions_bid_id_fkey"
		}),
	foreignKey({
			columns: [table.byUserId],
			foreignColumns: [users.id],
			name: "bid_retractions_by_user_id_fkey"
		}),
	unique("bid_retractions_bid_id_key").on(table.bidId),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM bids x
  WHERE (x.id = bid_retractions.bid_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM bids x
  WHERE (x.id = bid_retractions.bid_id)))`  }),
]);

export const bidFlags = pgTable("bid_flags", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	listingId: uuid("listing_id").notNull(),
	kind: text().notNull(),
	bidderIds: uuid("bidder_ids").array().notNull(),
	status: text().default('open').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.listingId],
			foreignColumns: [listings.id],
			name: "bid_flags_listing_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM listings x
  WHERE (x.id = bid_flags.listing_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM listings x
  WHERE (x.id = bid_flags.listing_id)))`  }),
	check("bid_flags_kind_check", sql`kind = ANY (ARRAY['shared_device'::text, 'shared_ip'::text, 'cap_reached'::text, 'velocity'::text])`),
	check("bid_flags_status_check", sql`status = ANY (ARRAY['open'::text, 'dismissed'::text, 'actioned'::text])`),
]);

export const listings = pgTable("listings", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('AU'::text)`).notNull(),
	tenantId: uuid("tenant_id").notNull(),
	eventId: uuid("event_id"),
	lotNo: integer("lot_no"),
	listingRequestId: uuid("listing_request_id"),
	vehicleId: uuid("vehicle_id").notNull(),
	source: text().notNull(),
	sellerUserId: uuid("seller_user_id"),
	sellerTenantId: uuid("seller_tenant_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	startMinor: bigint("start_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	reserveMinor: bigint("reserve_minor", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	incrementMinor: bigint("increment_minor", { mode: "number" }).default(50000).notNull(),
	locationKind: text("location_kind").notNull(),
	locationId: uuid("location_id").notNull(),
	bayId: uuid("bay_id"),
	viewingHours: text("viewing_hours"),
	inspection: jsonb(),
	closesAt: timestamp("closes_at", { withTimezone: true, mode: 'string' }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	currentBidMinor: bigint("current_bid_minor", { mode: "number" }),
	bidCount: integer("bid_count").default(0).notNull(),
	status: text().default('requested').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("listings_event").using("btree", table.eventId.asc().nullsLast().op("uuid_ops"), table.closesAt.asc().nullsLast().op("timestamptz_ops")),
	foreignKey({
			columns: [table.bayId],
			foreignColumns: [bays.id],
			name: "listings_bay_id_fkey"
		}),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [auctionEvents.id],
			name: "listings_event_id_fkey"
		}),
	foreignKey({
			columns: [table.listingRequestId],
			foreignColumns: [listingRequests.id],
			name: "listings_listing_request_id_fkey"
		}),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locations.id],
			name: "listings_location_id_fkey"
		}),
	foreignKey({
			columns: [table.sellerTenantId],
			foreignColumns: [tenants.id],
			name: "listings_seller_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.sellerUserId],
			foreignColumns: [users.id],
			name: "listings_seller_user_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "listings_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.vehicleId],
			foreignColumns: [vehicles.id],
			name: "listings_vehicle_id_fkey"
		}),
	unique("listings_code_key").on(table.code),
	unique("listings_event_id_lot_no_key").on(table.eventId, table.lotNo),
	pgPolicy("p_seller", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`((seller_user_id = app.current_user_id()) OR (seller_tenant_id = app.current_tenant()))` }),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"] }),
	check("listings_location_kind_check", sql`location_kind = ANY (ARRAY['yard'::text, 'caraj_warehouse'::text])`),
	check("listings_source_check", sql`source = ANY (ARRAY['individual_app'::text, 'company_consignment'::text, 'provider_stock'::text])`),
	check("listings_status_check", sql`status = ANY (ARRAY['requested'::text, 'inspection_booked'::text, 'inspected'::text, 'ready'::text, 'published'::text, 'live'::text, 'sold'::text, 'below_reserve'::text, 'seller_accepted'::text, 'relisted'::text, 'withdrawn'::text, 'closed'::text])`),
]);

export const bidderProfiles = pgTable("bidder_profiles", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id"),
	bidderTenantId: uuid("bidder_tenant_id"),
	kyc: text().notNull(),
	kycVerifiedAt: timestamp("kyc_verified_at", { withTimezone: true, mode: 'string' }),
	status: text().default('pending').notNull(),
	blockedReason: text("blocked_reason"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("bidder_profiles_tenant").using("btree", table.bidderTenantId.asc().nullsLast().op("uuid_ops")).where(sql`(bidder_tenant_id IS NOT NULL)`),
	uniqueIndex("bidder_profiles_user").using("btree", table.userId.asc().nullsLast().op("uuid_ops")).where(sql`(user_id IS NOT NULL)`),
	foreignKey({
			columns: [table.bidderTenantId],
			foreignColumns: [tenants.id],
			name: "bidder_profiles_bidder_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "bidder_profiles_user_id_fkey"
		}),
	pgPolicy("p_house", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`app.bidder_has_deposit_here(id)` }),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"] }),
	check("bidder_profiles_check", sql`num_nonnulls(user_id, bidder_tenant_id) = 1`),
	check("bidder_profiles_kyc_check", sql`kyc = ANY (ARRAY['nafath'::text, 'wathq'::text])`),
	check("bidder_profiles_status_check", sql`status = ANY (ARRAY['pending'::text, 'active'::text, 'unpaid'::text, 'blocked'::text])`),
]);

export const ownershipDocTemplates = pgTable("ownership_doc_templates", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	type: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	feeMinor: bigint("fee_minor", { mode: "number" }).notNull(),
	slaHours: integer("sla_hours").notNull(),
	documents: jsonb().notNull(),
	active: boolean().default(true).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "ownership_doc_templates_tenant_id_fkey"
		}),
	unique("ownership_doc_templates_tenant_id_type_key").on(table.tenantId, table.type),
	pgPolicy("p_public_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`active` }),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"] }),
	check("ownership_doc_templates_type_check", sql`type = ANY (ARRAY['individual_to_individual'::text, 'company_to_individual'::text, 'post_auction'::text, 'mortgaged'::text])`),
]);

export const ownershipTransfers = pgTable("ownership_transfers", {
	orderId: uuid("order_id").primaryKey().notNull(),
	type: text().notNull(),
	sellerUserId: uuid("seller_user_id"),
	sellerTenantId: uuid("seller_tenant_id"),
	sellerName: text("seller_name"),
	buyerUserId: uuid("buyer_user_id"),
	buyerTenantId: uuid("buyer_tenant_id"),
	buyerName: text("buyer_name"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	contractPriceMinor: bigint("contract_price_minor", { mode: "number" }),
	saleId: uuid("sale_id"),
	attendMode: text("attend_mode").default('office').notNull(),
	status: text().default('documents').notNull(),
	authorityRef: text("authority_ref"),
	transferredAt: timestamp("transferred_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.buyerTenantId],
			foreignColumns: [tenants.id],
			name: "ownership_transfers_buyer_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.buyerUserId],
			foreignColumns: [users.id],
			name: "ownership_transfers_buyer_user_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "ownership_transfers_order_id_fkey"
		}),
	foreignKey({
			columns: [table.saleId],
			foreignColumns: [sales.id],
			name: "ownership_transfers_sale_id_fkey"
		}),
	foreignKey({
			columns: [table.sellerTenantId],
			foreignColumns: [tenants.id],
			name: "ownership_transfers_seller_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.sellerUserId],
			foreignColumns: [users.id],
			name: "ownership_transfers_seller_user_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = ownership_transfers.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = ownership_transfers.order_id)))`  }),
	check("ownership_transfers_attend_mode_check", sql`attend_mode = ANY (ARRAY['office'::text, 'on_behalf'::text, 'both_parties'::text])`),
	check("ownership_transfers_status_check", sql`status = ANY (ARRAY['documents'::text, 'verifying'::text, 'submitted'::text, 'transferred'::text, 'rejected'::text, 'cancelled'::text])`),
	check("ownership_transfers_type_check", sql`type = ANY (ARRAY['individual_to_individual'::text, 'company_to_individual'::text, 'post_auction'::text, 'mortgaged'::text])`),
]);

export const paymentMethods = pgTable("payment_methods", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id"),
	tenantId: uuid("tenant_id"),
	method: payMethod().notNull(),
	gatewayToken: text("gateway_token").notNull(),
	brand: text(),
	last4: text(),
	expMonth: smallint("exp_month"),
	expYear: smallint("exp_year"),
	label: text(),
	isDefault: boolean("is_default").default(false).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	deletedAt: timestamp("deleted_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	uniqueIndex("payment_methods_one_default").using("btree", sql`COALESCE(user_id`).where(sql`(is_default AND (deleted_at IS NULL))`),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "payment_methods_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "payment_methods_user_id_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((user_id = app.current_user_id()) OR (tenant_id = app.current_tenant()))`, withCheck: sql`((user_id = app.current_user_id()) OR (tenant_id = app.current_tenant()))`  }),
	check("payment_methods_check", sql`num_nonnulls(user_id, tenant_id) = 1`),
	check("payment_methods_method_check", sql`method = ANY (ARRAY['mada'::pay_method, 'apple_pay'::pay_method, 'stc_pay'::pay_method, 'card'::pay_method])`),
]);

export const payments = pgTable("payments", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id"),
	purpose: text().default('order').notNull(),
	payerUserId: uuid("payer_user_id"),
	payerTenantId: uuid("payer_tenant_id"),
	method: payMethod().notNull(),
	paymentMethodId: uuid("payment_method_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	walletPartMinor: bigint("wallet_part_minor", { mode: "number" }).default(0).notNull(),
	gatewayRef: text("gateway_ref"),
	status: paymentStatus().default('initiated').notNull(),
	failureReason: text("failure_reason"),
	capturedAt: timestamp("captured_at", { withTimezone: true, mode: 'string' }),
	idempotencyKey: text("idempotency_key"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("payments_order").using("btree", table.orderId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "payments_order_id_fkey"
		}),
	foreignKey({
			columns: [table.payerTenantId],
			foreignColumns: [tenants.id],
			name: "payments_payer_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.payerUserId],
			foreignColumns: [users.id],
			name: "payments_payer_user_id_fkey"
		}),
	foreignKey({
			columns: [table.paymentMethodId],
			foreignColumns: [paymentMethods.id],
			name: "payments_payment_method_id_fkey"
		}),
	unique("payments_gateway_ref_key").on(table.gatewayRef),
	unique("payments_idempotency_key_key").on(table.idempotencyKey),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((payer_user_id = app.current_user_id()) OR (payer_tenant_id = app.current_tenant()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = payments.order_id))))`, withCheck: sql`((payer_user_id = app.current_user_id()) OR (payer_tenant_id = app.current_tenant()))`  }),
	check("payments_amount_minor_check", sql`amount_minor > 0`),
	check("payments_purpose_check", sql`purpose = ANY (ARRAY['order'::text, 'storage_renewal'::text, 'auction_deposit'::text, 'auction_balance'::text, 'addon'::text, 'plan'::text, 'invoice'::text])`),
]);

export const addresses = pgTable("addresses", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	label: text().notNull(),
	text: text().notNull(),
	nationalAddressCode: text("national_address_code"),
	nationalAddressVerifiedAt: timestamp("national_address_verified_at", { withTimezone: true, mode: 'string' }),
	lat: doublePrecision(),
	lng: doublePrecision(),
	isDefault: boolean("is_default").default(false).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	uniqueIndex("addresses_one_default").using("btree", table.userId.asc().nullsLast().op("uuid_ops")).where(sql`is_default`),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "addresses_user_id_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(user_id = app.current_user_id())`, withCheck: sql`(user_id = app.current_user_id())`  }),
]);

export const ownershipDocuments = pgTable("ownership_documents", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	docKey: text("doc_key").notNull(),
	fileId: uuid("file_id"),
	status: text().default('missing').notNull(),
	note: text(),
}, (table) => [
	foreignKey({
			columns: [table.fileId],
			foreignColumns: [files.id],
			name: "ownership_documents_file_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [ownershipTransfers.orderId],
			name: "ownership_documents_order_id_fkey"
		}).onDelete("cascade"),
	unique("ownership_documents_order_id_doc_key_key").on(table.orderId, table.docKey),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM ownership_transfers x
  WHERE (x.order_id = ownership_documents.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM ownership_transfers x
  WHERE (x.order_id = ownership_documents.order_id)))`  }),
	check("ownership_documents_status_check", sql`status = ANY (ARRAY['missing'::text, 'uploaded'::text, 'verified'::text, 'rejected'::text])`),
]);

export const claims = pgTable("claims", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('CL'::text)`).notNull(),
	orderId: uuid("order_id").notNull(),
	claimantUserId: uuid("claimant_user_id"),
	claimantTenantId: uuid("claimant_tenant_id"),
	providerTenantId: uuid("provider_tenant_id").notNull(),
	type: text().notNull(),
	description: text().notNull(),
	zones: text().array().default([]).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	requestedMinor: bigint("requested_minor", { mode: "number" }).notNull(),
	holdTransactionId: uuid("hold_transaction_id"),
	status: claimStatus().default('new').notNull(),
	providerResponse: text("provider_response"),
	providerRespondedAt: timestamp("provider_responded_at", { withTimezone: true, mode: 'string' }),
	deadlineAt: timestamp("deadline_at", { withTimezone: true, mode: 'string' }).notNull(),
	openedAt: timestamp("opened_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	closedAt: timestamp("closed_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("claims_provider").using("btree", table.providerTenantId.asc().nullsLast().op("uuid_ops"), table.status.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.claimantTenantId],
			foreignColumns: [tenants.id],
			name: "claims_claimant_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.claimantUserId],
			foreignColumns: [users.id],
			name: "claims_claimant_user_id_fkey"
		}),
	foreignKey({
			columns: [table.holdTransactionId],
			foreignColumns: [ledgerTransactions.id],
			name: "claims_hold_transaction_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "claims_order_id_fkey"
		}),
	foreignKey({
			columns: [table.providerTenantId],
			foreignColumns: [tenants.id],
			name: "claims_provider_tenant_id_fkey"
		}),
	unique("claims_code_key").on(table.code),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((claimant_user_id = app.current_user_id()) OR (claimant_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()))`, withCheck: sql`((claimant_user_id = app.current_user_id()) OR (claimant_tenant_id = app.current_tenant()) OR (provider_tenant_id = app.current_tenant()))`  }),
	check("claims_check", sql`num_nonnulls(claimant_user_id, claimant_tenant_id) >= 1`),
	check("claims_provider_response_check", sql`provider_response = ANY (ARRAY['accept_full'::text, 'offer_split'::text, 'reject'::text])`),
	check("claims_type_check", sql`type = ANY (ARRAY['damage'::text, 'delay'::text, 'loss'::text, 'other'::text])`),
]);

export const statements = pgTable("statements", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	ref: text().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	periodStart: date("period_start").notNull(),
	periodEnd: date("period_end").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	openingMinor: bigint("opening_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	invoicesMinor: bigint("invoices_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	creditsMinor: bigint("credits_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	closingMinor: bigint("closing_minor", { mode: "number" }).notNull(),
	aging: jsonb().notNull(),
	byCostCentre: jsonb("by_cost_centre").notNull(),
	pdfFileId: uuid("pdf_file_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.pdfFileId],
			foreignColumns: [files.id],
			name: "statements_pdf_file_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "statements_tenant_id_fkey"
		}),
	unique("statements_ref_key").on(table.ref),
	unique("statements_tenant_id_period_start_key").on(table.tenantId, table.periodStart),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("statements_check", sql`closing_minor = ((opening_minor + invoices_minor) - credits_minor)`),
]);

export const invoiceLines = pgTable("invoice_lines", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	invoiceId: uuid("invoice_id").notNull(),
	lineNo: smallint("line_no").notNull(),
	description: text().notNull(),
	orderId: uuid("order_id"),
	quantity: numeric({ precision: 12, scale:  3 }).default('1').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	unitPriceMinor: bigint("unit_price_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	discountMinor: bigint("discount_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taxableMinor: bigint("taxable_minor", { mode: "number" }).notNull(),
	vatRateBp: integer("vat_rate_bp").default(1500).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	vatMinor: bigint("vat_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalMinor: bigint("total_minor", { mode: "number" }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoices.id],
			name: "invoice_lines_invoice_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "invoice_lines_order_id_fkey"
		}),
	unique("invoice_lines_invoice_id_line_no_key").on(table.invoiceId, table.lineNo),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM invoices x
  WHERE (x.id = invoice_lines.invoice_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM invoices x
  WHERE (x.id = invoice_lines.invoice_id)))`  }),
	check("invoice_lines_check", sql`total_minor = (taxable_minor + vat_minor)`),
]);

export const auctionPlatformRules = pgTable("auction_platform_rules", {
	id: smallint().default(1).primaryKey().notNull(),
	maxCommissionBp: integer("max_commission_bp").default(500).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	minDepositMinor: bigint("min_deposit_minor", { mode: "number" }).default(200000).notNull(),
	maxCapMultiplier: integer("max_cap_multiplier").default(50).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	companyBidApprovalMinor: bigint("company_bid_approval_minor", { mode: "number" }).default(10000000).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
	check("auction_platform_rules_id_check", sql`id = 1`),
]);

export const settlementLines = pgTable("settlement_lines", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	settlementId: uuid("settlement_id").notNull(),
	kind: text().notNull(),
	orderId: uuid("order_id"),
	refCode: text("ref_code"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "settlement_lines_order_id_fkey"
		}),
	foreignKey({
			columns: [table.settlementId],
			foreignColumns: [settlements.id],
			name: "settlement_lines_settlement_id_fkey"
		}).onDelete("cascade"),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM settlements x
  WHERE (x.id = settlement_lines.settlement_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM settlements x
  WHERE (x.id = settlement_lines.settlement_id)))`  }),
	check("settlement_lines_kind_check", sql`kind = ANY (ARRAY['order'::text, 'fee'::text, 'claim_hold'::text, 'claim_release'::text, 'claim_deduction'::text, 'refund_charge'::text, 'adjustment'::text])`),
]);

export const refunds = pgTable("refunds", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	paymentId: uuid("payment_id"),
	orderId: uuid("order_id"),
	userId: uuid("user_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
	destination: text().notNull(),
	reason: text().notNull(),
	gatewayRef: text("gateway_ref"),
	status: text().default('requested').notNull(),
	requestedBy: uuid("requested_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	completedAt: timestamp("completed_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "refunds_order_id_fkey"
		}),
	foreignKey({
			columns: [table.paymentId],
			foreignColumns: [payments.id],
			name: "refunds_payment_id_fkey"
		}),
	foreignKey({
			columns: [table.requestedBy],
			foreignColumns: [users.id],
			name: "refunds_requested_by_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "refunds_user_id_fkey"
		}),
	pgPolicy("p_party", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`((user_id = app.current_user_id()) OR (EXISTS ( SELECT 1
   FROM orders o
  WHERE (o.id = refunds.order_id))))` }),
	check("refunds_amount_minor_check", sql`amount_minor > 0`),
	check("refunds_destination_check", sql`destination = ANY (ARRAY['original_method'::text, 'wallet'::text])`),
	check("refunds_status_check", sql`status = ANY (ARRAY['requested'::text, 'processing'::text, 'succeeded'::text, 'failed'::text])`),
]);

export const settlements = pgTable("settlements", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('SE'::text)`).notNull(),
	providerTenantId: uuid("provider_tenant_id").notNull(),
	periodStart: date("period_start").notNull(),
	periodEnd: date("period_end").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	grossMinor: bigint("gross_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	feesMinor: bigint("fees_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	claimsHeldMinor: bigint("claims_held_minor", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	adjustmentsMinor: bigint("adjustments_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	netMinor: bigint("net_minor", { mode: "number" }).notNull(),
	status: text().default('draft').notNull(),
	approvedBy: uuid("approved_by"),
	approvedAt: timestamp("approved_at", { withTimezone: true, mode: 'string' }),
	gatewayRef: text("gateway_ref"),
	ibanLast4: text("iban_last4"),
	feeInvoiceId: uuid("fee_invoice_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.approvedBy],
			foreignColumns: [users.id],
			name: "settlements_approved_by_fkey"
		}),
	foreignKey({
			columns: [table.feeInvoiceId],
			foreignColumns: [invoices.id],
			name: "settlements_fee_invoice_id_fkey"
		}),
	foreignKey({
			columns: [table.providerTenantId],
			foreignColumns: [tenants.id],
			name: "settlements_provider_tenant_id_fkey"
		}),
	unique("settlements_code_key").on(table.code),
	unique("settlements_provider_tenant_id_period_start_key").on(table.providerTenantId, table.periodStart),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(provider_tenant_id = app.current_tenant())`, withCheck: sql`(provider_tenant_id = app.current_tenant())`  }),
	check("settlements_check", sql`net_minor = (((gross_minor - fees_minor) - claims_held_minor) + adjustments_minor)`),
	check("settlements_status_check", sql`status = ANY (ARRAY['draft'::text, 'approved'::text, 'sent'::text, 'paid'::text, 'failed'::text])`),
]);

export const creditAccounts = pgTable("credit_accounts", {
	tenantId: uuid("tenant_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	limitMinor: bigint("limit_minor", { mode: "number" }).notNull(),
	termsDays: integer("terms_days").default(30).notNull(),
	status: text().default('active').notNull(),
	approvedBy: uuid("approved_by"),
	approvedAt: timestamp("approved_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.approvedBy],
			foreignColumns: [users.id],
			name: "credit_accounts_approved_by_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "credit_accounts_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("credit_accounts_status_check", sql`status = ANY (ARRAY['active'::text, 'on_hold'::text, 'closed'::text])`),
]);

export const claimDecisions = pgTable("claim_decisions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	claimId: uuid("claim_id").notNull(),
	level: smallint().notNull(),
	decidedBy: uuid("decided_by").notNull(),
	outcome: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountMinor: bigint("amount_minor", { mode: "number" }).default(0).notNull(),
	reasoning: text().notNull(),
	destination: text(),
	decidedAt: timestamp("decided_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	appealUntil: timestamp("appeal_until", { withTimezone: true, mode: 'string' }),
	customerAction: text("customer_action"),
	customerActionAt: timestamp("customer_action_at", { withTimezone: true, mode: 'string' }),
	appealReason: text("appeal_reason"),
}, (table) => [
	foreignKey({
			columns: [table.claimId],
			foreignColumns: [claims.id],
			name: "claim_decisions_claim_id_fkey"
		}),
	foreignKey({
			columns: [table.decidedBy],
			foreignColumns: [users.id],
			name: "claim_decisions_decided_by_fkey"
		}),
	unique("claim_decisions_claim_id_level_key").on(table.claimId, table.level),
	pgPolicy("p_customer_action", { as: "permissive", for: "update", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM claims c
  WHERE ((c.id = claim_decisions.claim_id) AND ((c.claimant_user_id = app.current_user_id()) OR (c.claimant_tenant_id = app.current_tenant())))))` }),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"] }),
	check("claim_decisions_customer_action_check", sql`customer_action = ANY (ARRAY['accepted'::text, 'appealed'::text, 'auto_accepted'::text])`),
	check("claim_decisions_destination_check", sql`destination = ANY (ARRAY['wallet'::text, 'original_method'::text, 'invoice_credit'::text])`),
	check("claim_decisions_level_check", sql`level = ANY (ARRAY[1, 2])`),
	check("claim_decisions_outcome_check", sql`outcome = ANY (ARRAY['provider_full'::text, 'split'::text, 'reject'::text, 'uphold'::text, 'revise'::text])`),
]);

export const tickets = pgTable("tickets", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('SP'::text)`).notNull(),
	tenantId: uuid("tenant_id"),
	requesterUserId: uuid("requester_user_id"),
	requesterName: text("requester_name"),
	requesterContact: text("requester_contact"),
	category: text().notNull(),
	subject: text().notNull(),
	linkedRefType: text("linked_ref_type"),
	linkedRefId: uuid("linked_ref_id"),
	linkedRefCode: text("linked_ref_code"),
	priority: text().default('normal').notNull(),
	status: ticketStatus().default('open').notNull(),
	allowView: boolean("allow_view").default(false).notNull(),
	assigneeId: uuid("assignee_id"),
	slaDueAt: timestamp("sla_due_at", { withTimezone: true, mode: 'string' }),
	firstResponseAt: timestamp("first_response_at", { withTimezone: true, mode: 'string' }),
	csat: smallint(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	closedAt: timestamp("closed_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("tickets_queue").using("btree", table.status.asc().nullsLast().op("timestamptz_ops"), table.slaDueAt.asc().nullsLast().op("timestamptz_ops")),
	index("tickets_tenant").using("btree", table.tenantId.asc().nullsLast().op("timestamptz_ops"), table.createdAt.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.assigneeId],
			foreignColumns: [users.id],
			name: "tickets_assignee_id_fkey"
		}),
	foreignKey({
			columns: [table.requesterUserId],
			foreignColumns: [users.id],
			name: "tickets_requester_user_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "tickets_tenant_id_fkey"
		}),
	unique("tickets_code_key").on(table.code),
	pgPolicy("p_party", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`((tenant_id = app.current_tenant()) OR (requester_user_id = app.current_user_id()))`, withCheck: sql`((tenant_id = app.current_tenant()) OR (requester_user_id = app.current_user_id()))`  }),
	check("tickets_category_check", sql`category = ANY (ARRAY['order'::text, 'billing'::text, 'auction'::text, 'account'::text, 'technical'::text, 'claim'::text, 'provider_onboarding'::text, 'quote'::text, 'other'::text])`),
	check("tickets_csat_check", sql`(csat >= 1) AND (csat <= 5)`),
	check("tickets_priority_check", sql`priority = ANY (ARRAY['low'::text, 'normal'::text, 'high'::text, 'urgent'::text])`),
]);

export const ticketMessages = pgTable("ticket_messages", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	ticketId: uuid("ticket_id").notNull(),
	authorUserId: uuid("author_user_id"),
	authorLabel: text("author_label"),
	body: text().notNull(),
	internal: boolean().default(false).notNull(),
	attachments: uuid().array().default([]).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.authorUserId],
			foreignColumns: [users.id],
			name: "ticket_messages_author_user_id_fkey"
		}),
	foreignKey({
			columns: [table.ticketId],
			foreignColumns: [tickets.id],
			name: "ticket_messages_ticket_id_fkey"
		}).onDelete("cascade"),
	pgPolicy("p_write", { as: "permissive", for: "insert", to: ["caraj_app"], withCheck: sql`((NOT internal) AND (EXISTS ( SELECT 1
   FROM tickets t
  WHERE (t.id = ticket_messages.ticket_id))))`  }),
	pgPolicy("p_visible", { as: "permissive", for: "select", to: ["caraj_app"] }),
]);

export const impersonationSessions = pgTable("impersonation_sessions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	ref: text().notNull(),
	adminUserId: uuid("admin_user_id").notNull(),
	tenantId: uuid("tenant_id"),
	targetUserId: uuid("target_user_id"),
	ticketId: uuid("ticket_id").notNull(),
	reason: text().notNull(),
	scope: text().default('read').notNull(),
	approvedBy: uuid("approved_by"),
	startedAt: timestamp("started_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	endedAt: timestamp("ended_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	foreignKey({
			columns: [table.adminUserId],
			foreignColumns: [users.id],
			name: "impersonation_sessions_admin_user_id_fkey"
		}),
	foreignKey({
			columns: [table.approvedBy],
			foreignColumns: [users.id],
			name: "impersonation_sessions_approved_by_fkey"
		}),
	foreignKey({
			columns: [table.targetUserId],
			foreignColumns: [users.id],
			name: "impersonation_sessions_target_user_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "impersonation_sessions_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.ticketId],
			foreignColumns: [tickets.id],
			name: "impersonation_sessions_ticket_id_fkey"
		}),
	unique("impersonation_sessions_ref_key").on(table.ref),
	pgPolicy("p_subject", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`((tenant_id = app.current_tenant()) OR (target_user_id = app.current_user_id()))` }),
	check("impersonation_sessions_check", sql`expires_at <= (started_at + '00:30:00'::interval)`),
	check("impersonation_sessions_check1", sql`(scope = 'read'::text) OR ((approved_by IS NOT NULL) AND (approved_by <> admin_user_id))`),
	check("impersonation_sessions_check2", sql`num_nonnulls(tenant_id, target_user_id) >= 1`),
	check("impersonation_sessions_scope_check", sql`scope = ANY (ARRAY['read'::text, 'limited_edit'::text])`),
]);

export const notifications = pgTable("notifications", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	tenantId: uuid("tenant_id"),
	event: text().notNull(),
	title: text().notNull(),
	body: text().notNull(),
	link: text(),
	refCode: text("ref_code"),
	readAt: timestamp("read_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("notifications_inbox").using("btree", table.userId.asc().nullsLast().op("timestamptz_ops"), table.createdAt.desc().nullsFirst().op("timestamptz_ops")),
	index("notifications_unread").using("btree", table.userId.asc().nullsLast().op("uuid_ops")).where(sql`(read_at IS NULL)`),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "notifications_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notifications_user_id_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(user_id = app.current_user_id())`, withCheck: sql`(user_id = app.current_user_id())`  }),
]);

export const claimEvidence = pgTable("claim_evidence", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	claimId: uuid("claim_id").notNull(),
	byParty: text("by_party").notNull(),
	photoId: uuid("photo_id"),
	fileId: uuid("file_id"),
	angle: photoAngle(),
	note: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.claimId],
			foreignColumns: [claims.id],
			name: "claim_evidence_claim_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.fileId],
			foreignColumns: [files.id],
			name: "claim_evidence_file_id_fkey"
		}),
	foreignKey({
			columns: [table.photoId],
			foreignColumns: [photos.id],
			name: "claim_evidence_photo_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM claims x
  WHERE (x.id = claim_evidence.claim_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM claims x
  WHERE (x.id = claim_evidence.claim_id)))`  }),
	check("claim_evidence_by_party_check", sql`by_party = ANY (ARRAY['claimant'::text, 'provider'::text, 'platform'::text])`),
]);

export const outboundMessages = pgTable("outbound_messages", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	channel: channel().notNull(),
	userId: uuid("user_id"),
	tenantId: uuid("tenant_id"),
	toAddress: text("to_address").notNull(),
	event: text().notNull(),
	templateId: uuid("template_id"),
	vendor: text().notNull(),
	vendorMessageId: text("vendor_message_id"),
	status: text().default('queued').notNull(),
	error: text(),
	gatewayCallId: text("gateway_call_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("outbound_messages_vendor_id").using("btree", table.vendor.asc().nullsLast().op("text_ops"), table.vendorMessageId.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.templateId],
			foreignColumns: [notificationTemplates.id],
			name: "outbound_messages_template_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "outbound_messages_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "outbound_messages_user_id_fkey"
		}),
	check("outbound_messages_channel_check", sql`channel = ANY (ARRAY['sms'::channel, 'email'::channel, 'push'::channel])`),
	check("outbound_messages_status_check", sql`status = ANY (ARRAY['queued'::text, 'sent'::text, 'delivered'::text, 'bounced'::text, 'complained'::text, 'failed'::text])`),
]);

export const idempotencyKeys = pgTable("idempotency_keys", {
	key: text().primaryKey().notNull(),
	scope: text().notNull(),
	response: jsonb(),
	statusCode: integer("status_code"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	expiresAt: timestamp("expires_at", { withTimezone: true, mode: 'string' }).default(sql`(now() + '24:00:00'::interval)`).notNull(),
});

export const gatewayCallLogs = pgTable("gateway_call_logs", {
	id: text().primaryKey().notNull(),
	route: text().notNull(),
	connectorKey: text("connector_key").notNull(),
	tenantId: uuid("tenant_id"),
	statusCode: integer("status_code"),
	ok: boolean().notNull(),
	durationMs: integer("duration_ms"),
	attempt: smallint().default(1).notNull(),
	requestRedacted: jsonb("request_redacted"),
	responseRedacted: jsonb("response_redacted"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("gateway_call_logs_time").using("btree", table.createdAt.desc().nullsFirst().op("timestamptz_ops")),
]);

export const outboxEvents = pgTable("outbox_events", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "outbox_events_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	topic: text().notNull(),
	aggregateType: text("aggregate_type").notNull(),
	aggregateId: uuid("aggregate_id").notNull(),
	tenantIds: uuid("tenant_ids").array().default([]).notNull(),
	payload: jsonb().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	publishedAt: timestamp("published_at", { withTimezone: true, mode: 'string' }),
	attempts: smallint().default(0).notNull(),
}, (table) => [
	index("outbox_unpublished").using("btree", table.id.asc().nullsLast().op("int8_ops")).where(sql`(published_at IS NULL)`),
]);

export const moduleActivationRequests = pgTable("module_activation_requests", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	module: moduleKey().notNull(),
	items: jsonb().default({}).notNull(),
	status: text().default('draft').notNull(),
	submittedAt: timestamp("submitted_at", { withTimezone: true, mode: 'string' }),
	reviewedBy: uuid("reviewed_by"),
	reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: 'string' }),
	reviewNote: text("review_note"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.reviewedBy],
			foreignColumns: [users.id],
			name: "module_activation_requests_reviewed_by_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "module_activation_requests_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("module_activation_requests_module_check", sql`module = ANY (ARRAY['auction'::module_key, 'ownership'::module_key])`),
	check("module_activation_requests_status_check", sql`status = ANY (ARRAY['draft'::text, 'submitted'::text, 'changes_requested'::text, 'approved'::text, 'rejected'::text])`),
]);

export const providerApplications = pgTable("provider_applications", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	modules: moduleKey().array().notNull(),
	feeModel: feeModel("fee_model").notNull(),
	status: text().default('draft').notNull(),
	submittedAt: timestamp("submitted_at", { withTimezone: true, mode: 'string' }),
	decidedBy: uuid("decided_by"),
	decidedAt: timestamp("decided_at", { withTimezone: true, mode: 'string' }),
	decisionNote: text("decision_note"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.decidedBy],
			foreignColumns: [users.id],
			name: "provider_applications_decided_by_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "provider_applications_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("provider_applications_status_check", sql`status = ANY (ARRAY['draft'::text, 'submitted'::text, 'in_review'::text, 'changes_requested'::text, 'approved'::text, 'rejected'::text])`),
]);

export const providerCustomers = pgTable("provider_customers", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	ref: text().notNull(),
	kind: text().notNull(),
	linkedTenantId: uuid("linked_tenant_id"),
	linkedUserId: uuid("linked_user_id"),
	name: text().notNull(),
	crNumber: text("cr_number"),
	crVerifiedAt: timestamp("cr_verified_at", { withTimezone: true, mode: 'string' }),
	vatNumber: text("vat_number"),
	// TODO: failed to parse database type 'bytea'
	nationalIdEnc: bytea("national_id_enc"),
	nationalIdLast4: text("national_id_last4"),
	contactName: text("contact_name"),
	phone: text(),
	phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true, mode: 'string' }),
	// TODO: failed to parse database type 'citext'
	email: citext("email"),
	inviteStatus: text("invite_status").default('none').notNull(),
	invitedAt: timestamp("invited_at", { withTimezone: true, mode: 'string' }),
	notes: text(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("provider_customers_cr").using("btree", table.crNumber.asc().nullsLast().op("text_ops")),
	index("provider_customers_phone").using("btree", table.phone.asc().nullsLast().op("text_ops")),
	foreignKey({
			columns: [table.linkedTenantId],
			foreignColumns: [tenants.id],
			name: "provider_customers_linked_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.linkedUserId],
			foreignColumns: [users.id],
			name: "provider_customers_linked_user_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "provider_customers_tenant_id_fkey"
		}),
	unique("provider_customers_tenant_id_ref_key").on(table.tenantId, table.ref),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("provider_customers_invite_status_check", sql`invite_status = ANY (ARRAY['none'::text, 'sent'::text, 'joined'::text])`),
	check("provider_customers_kind_check", sql`kind = ANY (ARRAY['registered_company'::text, 'external_company'::text, 'individual'::text, 'app_individual'::text])`),
]);

export const costCentres = pgTable("cost_centres", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	branchId: uuid("branch_id"),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	budgetMinor: bigint("budget_minor", { mode: "number" }),
	period: text().default('monthly').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.branchId],
			foreignColumns: [branches.id],
			name: "cost_centres_branch_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "cost_centres_tenant_id_fkey"
		}),
	unique("cost_centres_tenant_id_name_key").on(table.tenantId, table.name),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const quoteRequests = pgTable("quote_requests", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('QT'::text)`).notNull(),
	audience: text().notNull(),
	contactName: text("contact_name").notNull(),
	orgName: text("org_name"),
	crNumber: text("cr_number"),
	phone: text().notNull(),
	// TODO: failed to parse database type 'citext'
	email: citext("email"),
	services: serviceKind().array().default([]).notNull(),
	planInterest: text("plan_interest"),
	volume: text(),
	cities: text(),
	notes: text(),
	status: text().default('new').notNull(),
	ownerUserId: uuid("owner_user_id"),
	ticketId: uuid("ticket_id"),
	quoteFileId: uuid("quote_file_id"),
	quotedAt: timestamp("quoted_at", { withTimezone: true, mode: 'string' }),
	validUntil: date("valid_until"),
	wonTenantId: uuid("won_tenant_id"),
	consentPrivacy: boolean("consent_privacy").default(true).notNull(),
	sourceIp: inet("source_ip"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.ownerUserId],
			foreignColumns: [users.id],
			name: "quote_requests_owner_user_id_fkey"
		}),
	foreignKey({
			columns: [table.quoteFileId],
			foreignColumns: [files.id],
			name: "quote_requests_quote_file_id_fkey"
		}),
	foreignKey({
			columns: [table.ticketId],
			foreignColumns: [tickets.id],
			name: "quote_requests_ticket_id_fkey"
		}),
	foreignKey({
			columns: [table.wonTenantId],
			foreignColumns: [tenants.id],
			name: "quote_requests_won_tenant_id_fkey"
		}),
	unique("quote_requests_code_key").on(table.code),
	check("quote_requests_audience_check", sql`audience = ANY (ARRAY['provider'::text, 'company'::text, 'individual'::text])`),
	check("quote_requests_status_check", sql`status = ANY (ARRAY['new'::text, 'contacted'::text, 'quoted'::text, 'won'::text, 'lost'::text])`),
]);

export const addons = pgTable("addons", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	key: text().notNull(),
	nameAr: text("name_ar").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceMinor: bigint("price_minor", { mode: "number" }).notNull(),
	period: text().notNull(),
	plans: text().array().default([]).notNull(),
	active: boolean().default(true).notNull(),
}, (table) => [
	unique("addons_key_key").on(table.key),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
	check("addons_period_check", sql`period = ANY (ARRAY['monthly'::text, 'one_off'::text])`),
]);

export const locations = pgTable("locations", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	type: locationType().notNull(),
	name: text().notNull(),
	ownerTenantId: uuid("owner_tenant_id"),
	cityId: uuid("city_id").notNull(),
	district: text(),
	address: text(),
	nationalAddressCode: text("national_address_code"),
	lat: doublePrecision().notNull(),
	lng: doublePrecision().notNull(),
	osmRef: text("osm_ref"),
	hours: jsonb().default({}).notNull(),
	capacity: integer(),
	visibleInOrderForm: boolean("visible_in_order_form").default(true).notNull(),
	status: text().default('active').notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("locations_city_type").using("btree", table.cityId.asc().nullsLast().op("uuid_ops"), table.type.asc().nullsLast().op("uuid_ops")).where(sql`(status = 'active'::text)`),
	foreignKey({
			columns: [table.cityId],
			foreignColumns: [cities.id],
			name: "locations_city_id_fkey"
		}),
	foreignKey({
			columns: [table.ownerTenantId],
			foreignColumns: [tenants.id],
			name: "locations_owner_tenant_id_fkey"
		}),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
	check("locations_status_check", sql`status = ANY (ARRAY['pending'::text, 'active'::text, 'inactive'::text])`),
]);

export const approvalRules = pgTable("approval_rules", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	subject: text().notNull(),
	service: serviceKind(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	minAmountMinor: bigint("min_amount_minor", { mode: "number" }).default(0).notNull(),
	steps: jsonb().notNull(),
	active: boolean().default(true).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "approval_rules_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
	check("approval_rules_subject_check", sql`subject = ANY (ARRAY['order'::text, 'bulk'::text, 'auction_bid'::text, 'auction_consignment'::text, 'provider_order'::text])`),
]);

export const approvalRequests = pgTable("approval_requests", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	ruleId: uuid("rule_id"),
	subject: text().notNull(),
	subjectId: uuid("subject_id").notNull(),
	subjectCode: text("subject_code"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountMinor: bigint("amount_minor", { mode: "number" }),
	status: approvalStatus().default('pending').notNull(),
	requestedBy: uuid("requested_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	decidedAt: timestamp("decided_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("approval_requests_open").using("btree", table.tenantId.asc().nullsLast().op("uuid_ops"), table.status.asc().nullsLast().op("uuid_ops")).where(sql`(status = 'pending'::approval_status)`),
	foreignKey({
			columns: [table.requestedBy],
			foreignColumns: [users.id],
			name: "approval_requests_requested_by_fkey"
		}),
	foreignKey({
			columns: [table.ruleId],
			foreignColumns: [approvalRules.id],
			name: "approval_requests_rule_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "approval_requests_tenant_id_fkey"
		}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const trackingPoints = pgTable("tracking_points", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "tracking_points_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	orderId: uuid("order_id").notNull(),
	driverUserId: uuid("driver_user_id").notNull(),
	lat: doublePrecision().notNull(),
	lng: doublePrecision().notNull(),
	speedKmh: real("speed_kmh"),
	heading: real(),
	at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("tracking_points_order").using("btree", table.orderId.asc().nullsLast().op("timestamptz_ops"), table.at.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.driverUserId],
			foreignColumns: [users.id],
			name: "tracking_points_driver_user_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "tracking_points_order_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = tracking_points.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = tracking_points.order_id)))`  }),
]);

export const handovers = pgTable("handovers", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	stopId: uuid("stop_id"),
	kind: text().notNull(),
	otpChallengeId: uuid("otp_challenge_id"),
	recipientName: text("recipient_name").notNull(),
	recipientPhone: text("recipient_phone"),
	signatureFileId: uuid("signature_file_id"),
	confirmedAt: timestamp("confirmed_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	lat: doublePrecision(),
	lng: doublePrecision(),
	driverUserId: uuid("driver_user_id"),
}, (table) => [
	foreignKey({
			columns: [table.driverUserId],
			foreignColumns: [users.id],
			name: "handovers_driver_user_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "handovers_order_id_fkey"
		}),
	foreignKey({
			columns: [table.otpChallengeId],
			foreignColumns: [otpChallenges.id],
			name: "handovers_otp_challenge_id_fkey"
		}),
	foreignKey({
			columns: [table.signatureFileId],
			foreignColumns: [files.id],
			name: "handovers_signature_file_id_fkey"
		}),
	foreignKey({
			columns: [table.stopId],
			foreignColumns: [transportStops.id],
			name: "handovers_stop_id_fkey"
		}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = handovers.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = handovers.order_id)))`  }),
	check("handovers_kind_check", sql`kind = ANY (ARRAY['pickup'::text, 'delivery'::text, 'exit'::text, 'auction_delivery'::text])`),
]);

export const handoverCertificates = pgTable("handover_certificates", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	code: text().default(sql`app.next_code('HC'::text)`).notNull(),
	handoverId: uuid("handover_id").notNull(),
	orderId: uuid("order_id").notNull(),
	pdfFileId: uuid("pdf_file_id"),
	verifyToken: text("verify_token").default(sql`encode(gen_random_bytes(12), 'hex'::text)`).notNull(),
	issuedAt: timestamp("issued_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.handoverId],
			foreignColumns: [handovers.id],
			name: "handover_certificates_handover_id_fkey"
		}),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "handover_certificates_order_id_fkey"
		}),
	foreignKey({
			columns: [table.pdfFileId],
			foreignColumns: [files.id],
			name: "handover_certificates_pdf_file_id_fkey"
		}),
	unique("handover_certificates_code_key").on(table.code),
	unique("handover_certificates_handover_id_key").on(table.handoverId),
	unique("handover_certificates_verify_token_key").on(table.verifyToken),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = handover_certificates.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = handover_certificates.order_id)))`  }),
]);

export const storageRenewals = pgTable("storage_renewals", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	orderId: uuid("order_id").notNull(),
	periodStart: date("period_start").notNull(),
	periodEnd: date("period_end").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
	status: text().default('scheduled').notNull(),
	attempts: smallint().default(0).notNull(),
	lastError: text("last_error"),
	graceUntil: date("grace_until"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dailyRateMinor: bigint("daily_rate_minor", { mode: "number" }),
	paymentId: uuid("payment_id"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [orders.id],
			name: "storage_renewals_order_id_fkey"
		}),
	foreignKey({
			columns: [table.paymentId],
			foreignColumns: [payments.id],
			name: "storage_renewals_payment_fk"
		}),
	unique("storage_renewals_order_id_period_start_key").on(table.orderId, table.periodStart),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = storage_renewals.order_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM orders x
  WHERE (x.id = storage_renewals.order_id)))`  }),
	check("storage_renewals_status_check", sql`status = ANY (ARRAY['scheduled'::text, 'paid'::text, 'failed'::text, 'grace'::text, 'daily_rate'::text, 'collections'::text, 'cancelled'::text])`),
]);

export const bids = pgTable("bids", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "bids_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	listingId: uuid("listing_id").notNull(),
	bidderId: uuid("bidder_id").notNull(),
	placedBy: uuid("placed_by").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
	needsApproval: boolean("needs_approval").default(false).notNull(),
	approvalRequestId: uuid("approval_request_id"),
	counted: boolean().default(true).notNull(),
	ip: inet(),
	deviceHash: text("device_hash"),
	at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	retractedAt: timestamp("retracted_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("bids_listing").using("btree", table.listingId.asc().nullsLast().op("int8_ops"), table.amountMinor.desc().nullsFirst().op("int8_ops")).where(sql`((retracted_at IS NULL) AND counted)`),
	foreignKey({
			columns: [table.approvalRequestId],
			foreignColumns: [approvalRequests.id],
			name: "bids_approval_request_id_fkey"
		}),
	foreignKey({
			columns: [table.bidderId],
			foreignColumns: [bidderProfiles.id],
			name: "bids_bidder_id_fkey"
		}),
	foreignKey({
			columns: [table.listingId],
			foreignColumns: [listings.id],
			name: "bids_listing_id_fkey"
		}),
	foreignKey({
			columns: [table.placedBy],
			foreignColumns: [users.id],
			name: "bids_placed_by_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`app.bidder_is_mine(bidder_id)`, withCheck: sql`app.bidder_is_mine(bidder_id)`  }),
	pgPolicy("p_house", { as: "permissive", for: "select", to: ["caraj_app"] }),
]);

export const auditEvents = pgTable("audit_events", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "audit_events_seq_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	ref: text().default(sql`(((((\'AUD-\'::text || to_char((now() AT TIME ZONE \'Asia/Riyadh\'::text), \'YY\'::text)) || \'-\'::text) || lpad(((floor((random() * (\'1000000\'::numeric)::double precision)))::integer)::text, 6, \'0\'::text)) || \'-\'::text) || substr((gen_random_uuid())::text, 1, 4))`).notNull(),
	at: timestamp({ withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	actorType: text("actor_type").notNull(),
	actorUserId: uuid("actor_user_id"),
	actorLabel: text("actor_label"),
	apiKeyId: uuid("api_key_id"),
	impersonationSessionId: uuid("impersonation_session_id"),
	tenantId: uuid("tenant_id"),
	category: text().notNull(),
	action: text().notNull(),
	objectType: text("object_type"),
	objectId: uuid("object_id"),
	objectRef: text("object_ref"),
	result: text().notNull(),
	ip: inet(),
	device: text(),
	reason: text(),
	diff: jsonb(),
	details: text(),
	prevHash: text("prev_hash"),
	hash: text().default('').notNull(),
}, (table) => [
	index("audit_events_category").using("btree", table.category.asc().nullsLast().op("text_ops"), table.at.desc().nullsFirst().op("timestamptz_ops")),
	index("audit_events_tenant").using("btree", table.tenantId.asc().nullsLast().op("uuid_ops"), table.at.desc().nullsFirst().op("timestamptz_ops")),
	foreignKey({
			columns: [table.actorUserId],
			foreignColumns: [users.id],
			name: "audit_events_actor_user_id_fkey"
		}),
	foreignKey({
			columns: [table.apiKeyId],
			foreignColumns: [apiKeys.id],
			name: "audit_events_api_key_id_fkey"
		}),
	foreignKey({
			columns: [table.impersonationSessionId],
			foreignColumns: [impersonationSessions.id],
			name: "audit_events_impersonation_session_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "audit_events_tenant_id_fkey"
		}),
	unique("audit_events_ref_key").on(table.ref),
	pgPolicy("p_append", { as: "permissive", for: "insert", to: ["caraj_app"], withCheck: sql`true`  }),
	check("audit_events_actor_type_check", sql`actor_type = ANY (ARRAY['user'::text, 'admin'::text, 'system'::text, 'api_key'::text, 'anonymous'::text])`),
	check("audit_events_category_check", sql`category = ANY (ARRAY['auth'::text, 'finance'::text, 'config'::text, 'entitlement'::text, 'role'::text, 'api'::text, 'impersonation'::text, 'claims'::text, 'orders'::text, 'data_export'::text, 'privacy'::text])`),
	check("audit_events_result_check", sql`result = ANY (ARRAY['ok'::text, 'warn'::text, 'denied'::text, 'error'::text, 'info'::text])`),
]);

export const ledgerEntries = pgTable("ledger_entries", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity({ name: "ledger_entries_id_seq", startWith: 1, increment: 1, minValue: 1, maxValue: 9223372036854775807, cache: 1 }),
	transactionId: uuid("transaction_id").notNull(),
	accountId: uuid("account_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	debitMinor: bigint("debit_minor", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	creditMinor: bigint("credit_minor", { mode: "number" }).default(0).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("ledger_entries_account").using("btree", table.accountId.asc().nullsLast().op("int8_ops"), table.id.asc().nullsLast().op("int8_ops")),
	index("ledger_entries_tx").using("btree", table.transactionId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.accountId],
			foreignColumns: [ledgerAccounts.id],
			name: "ledger_entries_account_id_fkey"
		}),
	foreignKey({
			columns: [table.transactionId],
			foreignColumns: [ledgerTransactions.id],
			name: "ledger_entries_transaction_id_fkey"
		}),
	pgPolicy("p_own", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM ledger_accounts a
  WHERE (a.id = ledger_entries.account_id)))` }),
	check("ledger_entries_check", sql`(debit_minor = 0) <> (credit_minor = 0)`),
	check("ledger_entries_credit_minor_check", sql`credit_minor >= 0`),
	check("ledger_entries_debit_minor_check", sql`debit_minor >= 0`),
]);

export const ledgerTransactions = pgTable("ledger_transactions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	kind: text().notNull(),
	refType: text("ref_type"),
	refId: uuid("ref_id"),
	refCode: text("ref_code"),
	memo: text(),
	idempotencyKey: text("idempotency_key"),
	createdBy: uuid("created_by"),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "ledger_transactions_created_by_fkey"
		}),
	unique("ledger_transactions_idempotency_key_key").on(table.idempotencyKey),
	pgPolicy("p_own", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM ledger_entries e
  WHERE (e.transaction_id = ledger_transactions.id)))` }),
]);

export const gatewayConnectors = pgTable("gateway_connectors", {
	key: text().primaryKey().notNull(),
	name: text().notNull(),
	capability: text().notNull(),
	adapter: text().notNull(),
	environment: text().default('sandbox').notNull(),
	status: text().default('disconnected').notNull(),
	config: jsonb().default({}).notNull(),
	secretRef: text("secret_ref"),
	keySuffix: text("key_suffix"),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	check("gateway_connectors_environment_check", sql`environment = ANY (ARRAY['mock'::text, 'sandbox'::text, 'production'::text])`),
	check("gateway_connectors_status_check", sql`status = ANY (ARRAY['connected'::text, 'degraded'::text, 'disconnected'::text])`),
]);

export const gatewayRoutePolicies = pgTable("gateway_route_policies", {
	route: text().primaryKey().notNull(),
	connectorKey: text("connector_key").notNull(),
	rateLimit: text("rate_limit"),
	timeoutMs: integer("timeout_ms").notNull(),
	retries: smallint().default(0).notNull(),
	backoff: text(),
	fallback: text(),
	idempotency: text(),
	active: boolean().default(true).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.connectorKey],
			foreignColumns: [gatewayConnectors.key],
			name: "gateway_route_policies_connector_key_fkey"
		}),
]);

export const gatewayWebhooks = pgTable("gateway_webhooks", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	vendor: text().notNull(),
	vendorEventId: text("vendor_event_id").notNull(),
	type: text().notNull(),
	signatureOk: boolean("signature_ok").notNull(),
	payload: jsonb().notNull(),
	receivedAt: timestamp("received_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	processedAt: timestamp("processed_at", { withTimezone: true, mode: 'string' }),
	error: text(),
}, (table) => [
	unique("gateway_webhooks_vendor_vendor_event_id_key").on(table.vendor, table.vendorEventId),
]);

export const rolePermissions = pgTable("role_permissions", {
	roleId: uuid("role_id").notNull(),
	permissionKey: text("permission_key").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.permissionKey],
			foreignColumns: [permissions.key],
			name: "role_permissions_permission_key_fkey"
		}),
	foreignKey({
			columns: [table.roleId],
			foreignColumns: [roles.id],
			name: "role_permissions_role_id_fkey"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.roleId, table.permissionKey], name: "role_permissions_pkey"}),
	pgPolicy("p_parent", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(EXISTS ( SELECT 1
   FROM roles x
  WHERE (x.id = role_permissions.role_id)))`, withCheck: sql`(EXISTS ( SELECT 1
   FROM roles x
  WHERE (x.id = role_permissions.role_id)))`  }),
]);

export const auctionWatchlist = pgTable("auction_watchlist", {
	userId: uuid("user_id").notNull(),
	listingId: uuid("listing_id").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	index("auction_watchlist_listing").using("btree", table.listingId.asc().nullsLast().op("uuid_ops")),
	foreignKey({
			columns: [table.listingId],
			foreignColumns: [listings.id],
			name: "auction_watchlist_listing_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "auction_watchlist_user_id_fkey"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.listingId], name: "auction_watchlist_pkey"}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(user_id = app.current_user_id())`, withCheck: sql`(user_id = app.current_user_id())`  }),
]);

export const notificationPrefs = pgTable("notification_prefs", {
	userId: uuid("user_id").notNull(),
	event: text().notNull(),
	channel: channel().notNull(),
	enabled: boolean().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notification_prefs_user_id_fkey"
		}),
	primaryKey({ columns: [table.userId, table.event, table.channel], name: "notification_prefs_pkey"}),
	pgPolicy("p_own", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(user_id = app.current_user_id())`, withCheck: sql`(user_id = app.current_user_id())`  }),
]);

export const planFeatures = pgTable("plan_features", {
	planId: uuid("plan_id").notNull(),
	featureKey: text("feature_key").notNull(),
	enabled: boolean().default(true).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	limitValue: bigint("limit_value", { mode: "number" }),
}, (table) => [
	foreignKey({
			columns: [table.featureKey],
			foreignColumns: [features.key],
			name: "plan_features_feature_key_fkey"
		}),
	foreignKey({
			columns: [table.planId],
			foreignColumns: [plans.id],
			name: "plan_features_plan_id_fkey"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.planId, table.featureKey], name: "plan_features_pkey"}),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const addonFeatures = pgTable("addon_features", {
	addonId: uuid("addon_id").notNull(),
	featureKey: text("feature_key").notNull(),
	grantBool: boolean("grant_bool"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	increment: bigint({ mode: "number" }),
}, (table) => [
	foreignKey({
			columns: [table.addonId],
			foreignColumns: [addons.id],
			name: "addon_features_addon_id_fkey"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.featureKey],
			foreignColumns: [features.key],
			name: "addon_features_feature_key_fkey"
		}),
	primaryKey({ columns: [table.addonId, table.featureKey], name: "addon_features_pkey"}),
	pgPolicy("p_read", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`true` }),
]);

export const moduleActivations = pgTable("module_activations", {
	tenantId: uuid("tenant_id").notNull(),
	module: moduleKey().notNull(),
	state: moduleState().default('off').notNull(),
	changedBy: uuid("changed_by"),
	changedAt: timestamp("changed_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.changedBy],
			foreignColumns: [users.id],
			name: "module_activations_changed_by_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "module_activations_tenant_id_fkey"
		}),
	primaryKey({ columns: [table.tenantId, table.module], name: "module_activations_pkey"}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const usageCounters = pgTable("usage_counters", {
	tenantId: uuid("tenant_id").notNull(),
	featureKey: text("feature_key").notNull(),
	period: text().default('lifetime').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	used: bigint({ mode: "number" }).default(0).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.featureKey],
			foreignColumns: [features.key],
			name: "usage_counters_feature_key_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "usage_counters_tenant_id_fkey"
		}),
	primaryKey({ columns: [table.tenantId, table.featureKey, table.period], name: "usage_counters_pkey"}),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"], using: sql`(tenant_id = app.current_tenant())`, withCheck: sql`(tenant_id = app.current_tenant())`  }),
]);

export const driverProfiles = pgTable("driver_profiles", {
	userId: uuid("user_id").notNull(),
	tenantId: uuid("tenant_id").notNull(),
	// TODO: failed to parse database type 'bytea'
	licenceNumberEnc: bytea("licence_number_enc"),
	licenceExpiresOn: date("licence_expires_on"),
	licenceFileId: uuid("licence_file_id"),
	idFileId: uuid("id_file_id"),
	selfieFileId: uuid("selfie_file_id"),
	truckId: uuid("truck_id"),
	branchId: uuid("branch_id"),
	status: text().default('pending_review').notNull(),
	online: boolean().default(false).notNull(),
	approvedBy: uuid("approved_by"),
	approvedAt: timestamp("approved_at", { withTimezone: true, mode: 'string' }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.approvedBy],
			foreignColumns: [users.id],
			name: "driver_profiles_approved_by_fkey"
		}),
	foreignKey({
			columns: [table.branchId],
			foreignColumns: [branches.id],
			name: "driver_profiles_branch_id_fkey"
		}),
	foreignKey({
			columns: [table.idFileId],
			foreignColumns: [files.id],
			name: "driver_profiles_id_file_id_fkey"
		}),
	foreignKey({
			columns: [table.licenceFileId],
			foreignColumns: [files.id],
			name: "driver_profiles_licence_file_id_fkey"
		}),
	foreignKey({
			columns: [table.selfieFileId],
			foreignColumns: [files.id],
			name: "driver_profiles_selfie_file_id_fkey"
		}),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "driver_profiles_tenant_id_fkey"
		}),
	foreignKey({
			columns: [table.truckId],
			foreignColumns: [trucks.id],
			name: "driver_profiles_truck_id_fkey"
		}),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "driver_profiles_user_id_fkey"
		}),
	primaryKey({ columns: [table.userId, table.tenantId], name: "driver_profiles_pkey"}),
	pgPolicy("p_self", { as: "permissive", for: "select", to: ["caraj_app"], using: sql`(user_id = app.current_user_id())` }),
	pgPolicy("p_tenant", { as: "permissive", for: "all", to: ["caraj_app"] }),
	check("driver_profiles_status_check", sql`status = ANY (ARRAY['invited'::text, 'pending_review'::text, 'active'::text, 'suspended'::text, 'left'::text])`),
]);
export const ledgerBalances = pgView("ledger_balances", {	accountId: uuid("account_id"),
	ownerType: text("owner_type"),
	tenantId: uuid("tenant_id"),
	userId: uuid("user_id"),
	providerCustomerId: uuid("provider_customer_id"),
	kind: text(),
	creditBalanceMinor: numeric("credit_balance_minor"),
}).as(sql`SELECT a.id AS account_id, a.owner_type, a.tenant_id, a.user_id, a.provider_customer_id, a.kind, COALESCE(sum(e.credit_minor - e.debit_minor), 0::numeric) AS credit_balance_minor FROM ledger_accounts a LEFT JOIN ledger_entries e ON e.account_id = a.id GROUP BY a.id`);

export const walletBalances = pgView("wallet_balances", {	userId: uuid("user_id"),
	balanceMinor: numeric("balance_minor"),
}).with({"securityInvoker":true}).as(sql`SELECT user_id, credit_balance_minor AS balance_minor FROM ledger_balances b WHERE kind = 'wallet'::text AND owner_type = 'user'::text`);

export const creditUsage = pgView("credit_usage", {	tenantId: uuid("tenant_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	limitMinor: bigint("limit_minor", { mode: "number" }),
	usedMinor: numeric("used_minor"),
}).with({"securityInvoker":true}).as(sql`SELECT tenant_id, limit_minor, COALESCE(( SELECT - b.credit_balance_minor FROM ledger_balances b WHERE b.owner_type = 'tenant'::text AND b.tenant_id = c.tenant_id AND b.kind = 'credit_receivable'::text), 0::numeric) AS used_minor FROM credit_accounts c`);

export const auctionEventsPublic = pgView("auction_events_public", {	id: uuid(),
	tenantId: uuid("tenant_id"),
	title: text(),
	format: text(),
	visibility: text(),
	startsAt: timestamp("starts_at", { withTimezone: true, mode: 'string' }),
	endsAt: timestamp("ends_at", { withTimezone: true, mode: 'string' }),
	status: text(),
}).as(sql`SELECT id, tenant_id, title, format, visibility, starts_at, ends_at, status FROM auction_events WHERE status = ANY (ARRAY['scheduled'::text, 'live'::text, 'paused'::text, 'closed'::text])`);

export const listingsPublic = pgView("listings_public", {	id: uuid(),
	code: text(),
	tenantId: uuid("tenant_id"),
	eventId: uuid("event_id"),
	lotNo: integer("lot_no"),
	vehicleId: uuid("vehicle_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	startMinor: bigint("start_minor", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	incrementMinor: bigint("increment_minor", { mode: "number" }),
	locationKind: text("location_kind"),
	locationId: uuid("location_id"),
	viewingHours: text("viewing_hours"),
	inspection: jsonb(),
	closesAt: timestamp("closes_at", { withTimezone: true, mode: 'string' }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	currentBidMinor: bigint("current_bid_minor", { mode: "number" }),
	bidCount: integer("bid_count"),
	reserveMet: boolean("reserve_met"),
	status: text(),
	year: smallint(),
	color: text(),
	odometerKm: integer("odometer_km"),
	trimId: uuid("trim_id"),
	coverFileId: uuid("cover_file_id"),
}).as(sql`SELECT l.id, l.code, l.tenant_id, l.event_id, l.lot_no, l.vehicle_id, l.start_minor, l.increment_minor, l.location_kind, l.location_id, l.viewing_hours, l.inspection, l.closes_at, l.current_bid_minor, l.bid_count, l.reserve_minor IS NOT NULL AND COALESCE(l.current_bid_minor, 0::bigint) >= l.reserve_minor AS reserve_met, l.status, v.year, v.color, v.odometer_km, v.trim_id, v.cover_file_id FROM listings l JOIN vehicles v ON v.id = l.vehicle_id WHERE l.status = ANY (ARRAY['published'::text, 'live'::text, 'sold'::text, 'below_reserve'::text, 'closed'::text])`);
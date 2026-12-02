// @ts-nocheck
/* eslint-disable */
import { relations } from "drizzle-orm/relations";
import { models, trims, users, tenantAddons, addons, tenants, files, devices, brands, legalDocuments, legalAcceptances, costCentres, vehicles, providerCustomers, providerApplications, applicationDocuments, tenantOverrides, features, vehicleEvents, platformFees, cities, transportRates, approvalSteps, approvalRequests, bulkBatches, bulkRows, orders, photos, transportStops, damageMarks, branches, driverInvites, trucks, locations, bays, assessmentJobs, auctionEvents, listingRequests, exitRequests, sales, listings, ownershipTransfers, bidderProfiles, deposits, payments, ledgerAccounts, invoices, orderStatusHistory, roles, platformStaff, plans, sessions, impersonationSessions, otpChallenges, passwordResets, memberships, apiKeys, storageRates, storagePackages, orderOffers, quotes, transportOrders, transportAssignments, assessmentLines, storageOrders, paymentMethods, auctionSettings, intakeInspections, handovers, bids, bidRetractions, bidFlags, ownershipDocTemplates, addresses, ownershipDocuments, claims, ledgerTransactions, statements, invoiceLines, settlementLines, settlements, refunds, creditAccounts, claimDecisions, tickets, ticketMessages, notifications, claimEvidence, notificationTemplates, outboundMessages, moduleActivationRequests, quoteRequests, approvalRules, trackingPoints, handoverCertificates, storageRenewals, auditEvents, ledgerEntries, gatewayConnectors, gatewayRoutePolicies, permissions, rolePermissions, auctionWatchlist, notificationPrefs, planFeatures, addonFeatures, moduleActivations, usageCounters, driverProfiles } from "./schema";

export const trimsRelations = relations(trims, ({one, many}) => ({
	model: one(models, {
		fields: [trims.modelId],
		references: [models.id]
	}),
	vehicles: many(vehicles),
}));

export const modelsRelations = relations(models, ({one, many}) => ({
	trims: many(trims),
	brand: one(brands, {
		fields: [models.brandId],
		references: [brands.id]
	}),
}));

export const tenantAddonsRelations = relations(tenantAddons, ({one}) => ({
	user: one(users, {
		fields: [tenantAddons.activatedBy],
		references: [users.id]
	}),
	addon: one(addons, {
		fields: [tenantAddons.addonId],
		references: [addons.id]
	}),
	tenant: one(tenants, {
		fields: [tenantAddons.tenantId],
		references: [tenants.id]
	}),
}));

export const usersRelations = relations(users, ({one, many}) => ({
	tenantAddons: many(tenantAddons),
	file: one(files, {
		fields: [users.avatarFileId],
		references: [files.id],
		relationName: "users_avatarFileId_files_id"
	}),
	devices: many(devices),
	legalAcceptances_signedBy: many(legalAcceptances, {
		relationName: "legalAcceptances_signedBy_users_id"
	}),
	legalAcceptances_userId: many(legalAcceptances, {
		relationName: "legalAcceptances_userId_users_id"
	}),
	vehicles: many(vehicles),
	tenantOverrides: many(tenantOverrides),
	vehicleEvents: many(vehicleEvents),
	platformFees: many(platformFees),
	approvalSteps: many(approvalSteps),
	bulkBatches: many(bulkBatches),
	photos: many(photos),
	damageMarks: many(damageMarks),
	driverInvites_invitedBy: many(driverInvites, {
		relationName: "driverInvites_invitedBy_users_id"
	}),
	driverInvites_userId: many(driverInvites, {
		relationName: "driverInvites_userId_users_id"
	}),
	assessmentJobs: many(assessmentJobs),
	listingRequests: many(listingRequests),
	ledgerAccounts: many(ledgerAccounts),
	invoices: many(invoices),
	orderStatusHistories: many(orderStatusHistory),
	platformStaffs: many(platformStaff),
	sessions: many(sessions),
	otpChallenges: many(otpChallenges),
	passwordResets: many(passwordResets),
	memberships_invitedBy: many(memberships, {
		relationName: "memberships_invitedBy_users_id"
	}),
	memberships_userId: many(memberships, {
		relationName: "memberships_userId_users_id"
	}),
	apiKeys: many(apiKeys),
	files_createdBy: many(files, {
		relationName: "files_createdBy_users_id"
	}),
	files_ownerUserId: many(files, {
		relationName: "files_ownerUserId_users_id"
	}),
	orderOffers: many(orderOffers),
	quotes: many(quotes),
	orders_createdBy: many(orders, {
		relationName: "orders_createdBy_users_id"
	}),
	orders_customerUserId: many(orders, {
		relationName: "orders_customerUserId_users_id"
	}),
	transportAssignments_assignedBy: many(transportAssignments, {
		relationName: "transportAssignments_assignedBy_users_id"
	}),
	transportAssignments_driverUserId: many(transportAssignments, {
		relationName: "transportAssignments_driverUserId_users_id"
	}),
	intakeInspections: many(intakeInspections),
	exitRequests: many(exitRequests),
	bidRetractions: many(bidRetractions),
	listings: many(listings),
	bidderProfiles: many(bidderProfiles),
	ownershipTransfers_buyerUserId: many(ownershipTransfers, {
		relationName: "ownershipTransfers_buyerUserId_users_id"
	}),
	ownershipTransfers_sellerUserId: many(ownershipTransfers, {
		relationName: "ownershipTransfers_sellerUserId_users_id"
	}),
	paymentMethods: many(paymentMethods),
	payments: many(payments),
	addresses: many(addresses),
	claims: many(claims),
	refunds_requestedBy: many(refunds, {
		relationName: "refunds_requestedBy_users_id"
	}),
	refunds_userId: many(refunds, {
		relationName: "refunds_userId_users_id"
	}),
	settlements: many(settlements),
	creditAccounts: many(creditAccounts),
	claimDecisions: many(claimDecisions),
	tickets_assigneeId: many(tickets, {
		relationName: "tickets_assigneeId_users_id"
	}),
	tickets_requesterUserId: many(tickets, {
		relationName: "tickets_requesterUserId_users_id"
	}),
	ticketMessages: many(ticketMessages),
	impersonationSessions_adminUserId: many(impersonationSessions, {
		relationName: "impersonationSessions_adminUserId_users_id"
	}),
	impersonationSessions_approvedBy: many(impersonationSessions, {
		relationName: "impersonationSessions_approvedBy_users_id"
	}),
	impersonationSessions_targetUserId: many(impersonationSessions, {
		relationName: "impersonationSessions_targetUserId_users_id"
	}),
	notifications: many(notifications),
	outboundMessages: many(outboundMessages),
	moduleActivationRequests: many(moduleActivationRequests),
	providerApplications: many(providerApplications),
	providerCustomers: many(providerCustomers),
	quoteRequests: many(quoteRequests),
	approvalRequests: many(approvalRequests),
	trackingPoints: many(trackingPoints),
	handovers: many(handovers),
	bids: many(bids),
	auditEvents: many(auditEvents),
	ledgerTransactions: many(ledgerTransactions),
	auctionWatchlists: many(auctionWatchlist),
	notificationPrefs: many(notificationPrefs),
	moduleActivations: many(moduleActivations),
	driverProfiles_approvedBy: many(driverProfiles, {
		relationName: "driverProfiles_approvedBy_users_id"
	}),
	driverProfiles_userId: many(driverProfiles, {
		relationName: "driverProfiles_userId_users_id"
	}),
}));

export const addonsRelations = relations(addons, ({many}) => ({
	tenantAddons: many(tenantAddons),
	addonFeatures: many(addonFeatures),
}));

export const tenantsRelations = relations(tenants, ({one, many}) => ({
	tenantAddons: many(tenantAddons),
	legalAcceptances: many(legalAcceptances),
	vehicles: many(vehicles),
	tenantOverrides: many(tenantOverrides),
	transportRates: many(transportRates),
	bulkBatches: many(bulkBatches),
	driverInvites: many(driverInvites),
	bays: many(bays),
	assessmentJobs_centreTenantId: many(assessmentJobs, {
		relationName: "assessmentJobs_centreTenantId_tenants_id"
	}),
	assessmentJobs_requestedByTenantId: many(assessmentJobs, {
		relationName: "assessmentJobs_requestedByTenantId_tenants_id"
	}),
	listingRequests_providerTenantId: many(listingRequests, {
		relationName: "listingRequests_providerTenantId_tenants_id"
	}),
	listingRequests_sellerTenantId: many(listingRequests, {
		relationName: "listingRequests_sellerTenantId_tenants_id"
	}),
	deposits: many(deposits),
	ledgerAccounts: many(ledgerAccounts),
	invoices_buyerTenantId: many(invoices, {
		relationName: "invoices_buyerTenantId_tenants_id"
	}),
	invoices_issuerTenantId: many(invoices, {
		relationName: "invoices_issuerTenantId_tenants_id"
	}),
	city: one(cities, {
		fields: [tenants.cityId],
		references: [cities.id]
	}),
	file: one(files, {
		fields: [tenants.logoFileId],
		references: [files.id],
		relationName: "tenants_logoFileId_files_id"
	}),
	plan: one(plans, {
		fields: [tenants.planId],
		references: [plans.id]
	}),
	roles: many(roles),
	branches: many(branches),
	sessions: many(sessions),
	memberships: many(memberships),
	apiKeys: many(apiKeys),
	files: many(files, {
		relationName: "files_tenantId_tenants_id"
	}),
	storageRates: many(storageRates),
	storagePackages: many(storagePackages),
	orderOffers: many(orderOffers),
	quotes_clientTenantId: many(quotes, {
		relationName: "quotes_clientTenantId_tenants_id"
	}),
	quotes_providerTenantId: many(quotes, {
		relationName: "quotes_providerTenantId_tenants_id"
	}),
	orders_clientTenantId: many(orders, {
		relationName: "orders_clientTenantId_tenants_id"
	}),
	orders_providerTenantId: many(orders, {
		relationName: "orders_providerTenantId_tenants_id"
	}),
	trucks: many(trucks),
	auctionEvents: many(auctionEvents),
	auctionSettings: many(auctionSettings),
	listings_sellerTenantId: many(listings, {
		relationName: "listings_sellerTenantId_tenants_id"
	}),
	listings_tenantId: many(listings, {
		relationName: "listings_tenantId_tenants_id"
	}),
	bidderProfiles: many(bidderProfiles),
	ownershipDocTemplates: many(ownershipDocTemplates),
	ownershipTransfers_buyerTenantId: many(ownershipTransfers, {
		relationName: "ownershipTransfers_buyerTenantId_tenants_id"
	}),
	ownershipTransfers_sellerTenantId: many(ownershipTransfers, {
		relationName: "ownershipTransfers_sellerTenantId_tenants_id"
	}),
	paymentMethods: many(paymentMethods),
	payments: many(payments),
	claims_claimantTenantId: many(claims, {
		relationName: "claims_claimantTenantId_tenants_id"
	}),
	claims_providerTenantId: many(claims, {
		relationName: "claims_providerTenantId_tenants_id"
	}),
	statements: many(statements),
	settlements: many(settlements),
	creditAccounts: many(creditAccounts),
	tickets: many(tickets),
	impersonationSessions: many(impersonationSessions),
	notifications: many(notifications),
	outboundMessages: many(outboundMessages),
	moduleActivationRequests: many(moduleActivationRequests),
	providerApplications: many(providerApplications),
	providerCustomers_linkedTenantId: many(providerCustomers, {
		relationName: "providerCustomers_linkedTenantId_tenants_id"
	}),
	providerCustomers_tenantId: many(providerCustomers, {
		relationName: "providerCustomers_tenantId_tenants_id"
	}),
	costCentres: many(costCentres),
	quoteRequests: many(quoteRequests),
	locations: many(locations),
	approvalRules: many(approvalRules),
	approvalRequests: many(approvalRequests),
	auditEvents: many(auditEvents),
	moduleActivations: many(moduleActivations),
	usageCounters: many(usageCounters),
	driverProfiles: many(driverProfiles),
}));

export const filesRelations = relations(files, ({one, many}) => ({
	users: many(users, {
		relationName: "users_avatarFileId_files_id"
	}),
	vehicles: many(vehicles),
	applicationDocuments: many(applicationDocuments),
	bulkBatches: many(bulkBatches),
	photos: many(photos),
	assessmentJobs: many(assessmentJobs),
	invoices_pdfFileId: many(invoices, {
		relationName: "invoices_pdfFileId_files_id"
	}),
	invoices_xmlFileId: many(invoices, {
		relationName: "invoices_xmlFileId_files_id"
	}),
	tenants: many(tenants, {
		relationName: "tenants_logoFileId_files_id"
	}),
	user_createdBy: one(users, {
		fields: [files.createdBy],
		references: [users.id],
		relationName: "files_createdBy_users_id"
	}),
	user_ownerUserId: one(users, {
		fields: [files.ownerUserId],
		references: [users.id],
		relationName: "files_ownerUserId_users_id"
	}),
	tenant: one(tenants, {
		fields: [files.tenantId],
		references: [tenants.id],
		relationName: "files_tenantId_tenants_id"
	}),
	ownershipDocuments: many(ownershipDocuments),
	statements: many(statements),
	claimEvidences: many(claimEvidence),
	quoteRequests: many(quoteRequests),
	handovers: many(handovers),
	handoverCertificates: many(handoverCertificates),
	driverProfiles_idFileId: many(driverProfiles, {
		relationName: "driverProfiles_idFileId_files_id"
	}),
	driverProfiles_licenceFileId: many(driverProfiles, {
		relationName: "driverProfiles_licenceFileId_files_id"
	}),
	driverProfiles_selfieFileId: many(driverProfiles, {
		relationName: "driverProfiles_selfieFileId_files_id"
	}),
}));

export const devicesRelations = relations(devices, ({one, many}) => ({
	user: one(users, {
		fields: [devices.userId],
		references: [users.id]
	}),
	sessions: many(sessions),
}));

export const brandsRelations = relations(brands, ({many}) => ({
	models: many(models),
}));

export const legalAcceptancesRelations = relations(legalAcceptances, ({one}) => ({
	legalDocument: one(legalDocuments, {
		fields: [legalAcceptances.documentId],
		references: [legalDocuments.id]
	}),
	user_signedBy: one(users, {
		fields: [legalAcceptances.signedBy],
		references: [users.id],
		relationName: "legalAcceptances_signedBy_users_id"
	}),
	tenant: one(tenants, {
		fields: [legalAcceptances.tenantId],
		references: [tenants.id]
	}),
	user_userId: one(users, {
		fields: [legalAcceptances.userId],
		references: [users.id],
		relationName: "legalAcceptances_userId_users_id"
	}),
}));

export const legalDocumentsRelations = relations(legalDocuments, ({many}) => ({
	legalAcceptances: many(legalAcceptances),
}));

export const vehiclesRelations = relations(vehicles, ({one, many}) => ({
	costCentre: one(costCentres, {
		fields: [vehicles.costCentreId],
		references: [costCentres.id]
	}),
	file: one(files, {
		fields: [vehicles.coverFileId],
		references: [files.id]
	}),
	providerCustomer: one(providerCustomers, {
		fields: [vehicles.ownerCustomerId],
		references: [providerCustomers.id]
	}),
	tenant: one(tenants, {
		fields: [vehicles.ownerTenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [vehicles.ownerUserId],
		references: [users.id]
	}),
	trim: one(trims, {
		fields: [vehicles.trimId],
		references: [trims.id]
	}),
	vehicleEvents: many(vehicleEvents),
	photos: many(photos),
	damageMarks: many(damageMarks),
	assessmentJobs: many(assessmentJobs),
	listingRequests: many(listingRequests),
	orders: many(orders),
	listings: many(listings),
}));

export const costCentresRelations = relations(costCentres, ({one, many}) => ({
	vehicles: many(vehicles),
	invoices: many(invoices),
	orders: many(orders),
	branch: one(branches, {
		fields: [costCentres.branchId],
		references: [branches.id]
	}),
	tenant: one(tenants, {
		fields: [costCentres.tenantId],
		references: [tenants.id]
	}),
}));

export const providerCustomersRelations = relations(providerCustomers, ({one, many}) => ({
	vehicles: many(vehicles),
	ledgerAccounts: many(ledgerAccounts),
	invoices: many(invoices),
	orders: many(orders),
	tenant_linkedTenantId: one(tenants, {
		fields: [providerCustomers.linkedTenantId],
		references: [tenants.id],
		relationName: "providerCustomers_linkedTenantId_tenants_id"
	}),
	user: one(users, {
		fields: [providerCustomers.linkedUserId],
		references: [users.id]
	}),
	tenant_tenantId: one(tenants, {
		fields: [providerCustomers.tenantId],
		references: [tenants.id],
		relationName: "providerCustomers_tenantId_tenants_id"
	}),
}));

export const applicationDocumentsRelations = relations(applicationDocuments, ({one}) => ({
	providerApplication: one(providerApplications, {
		fields: [applicationDocuments.applicationId],
		references: [providerApplications.id]
	}),
	file: one(files, {
		fields: [applicationDocuments.fileId],
		references: [files.id]
	}),
}));

export const providerApplicationsRelations = relations(providerApplications, ({one, many}) => ({
	applicationDocuments: many(applicationDocuments),
	user: one(users, {
		fields: [providerApplications.decidedBy],
		references: [users.id]
	}),
	tenant: one(tenants, {
		fields: [providerApplications.tenantId],
		references: [tenants.id]
	}),
}));

export const tenantOverridesRelations = relations(tenantOverrides, ({one}) => ({
	user: one(users, {
		fields: [tenantOverrides.createdBy],
		references: [users.id]
	}),
	feature: one(features, {
		fields: [tenantOverrides.featureKey],
		references: [features.key]
	}),
	tenant: one(tenants, {
		fields: [tenantOverrides.tenantId],
		references: [tenants.id]
	}),
}));

export const featuresRelations = relations(features, ({many}) => ({
	tenantOverrides: many(tenantOverrides),
	planFeatures: many(planFeatures),
	addonFeatures: many(addonFeatures),
	usageCounters: many(usageCounters),
}));

export const vehicleEventsRelations = relations(vehicleEvents, ({one}) => ({
	user: one(users, {
		fields: [vehicleEvents.actorUserId],
		references: [users.id]
	}),
	vehicle: one(vehicles, {
		fields: [vehicleEvents.vehicleId],
		references: [vehicles.id]
	}),
}));

export const platformFeesRelations = relations(platformFees, ({one}) => ({
	user: one(users, {
		fields: [platformFees.createdBy],
		references: [users.id]
	}),
}));

export const transportRatesRelations = relations(transportRates, ({one}) => ({
	city_fromCityId: one(cities, {
		fields: [transportRates.fromCityId],
		references: [cities.id],
		relationName: "transportRates_fromCityId_cities_id"
	}),
	tenant: one(tenants, {
		fields: [transportRates.tenantId],
		references: [tenants.id]
	}),
	city_toCityId: one(cities, {
		fields: [transportRates.toCityId],
		references: [cities.id],
		relationName: "transportRates_toCityId_cities_id"
	}),
}));

export const citiesRelations = relations(cities, ({many}) => ({
	transportRates_fromCityId: many(transportRates, {
		relationName: "transportRates_fromCityId_cities_id"
	}),
	transportRates_toCityId: many(transportRates, {
		relationName: "transportRates_toCityId_cities_id"
	}),
	tenants: many(tenants),
	branches: many(branches),
	locations: many(locations),
}));

export const approvalStepsRelations = relations(approvalSteps, ({one}) => ({
	user: one(users, {
		fields: [approvalSteps.approverId],
		references: [users.id]
	}),
	approvalRequest: one(approvalRequests, {
		fields: [approvalSteps.requestId],
		references: [approvalRequests.id]
	}),
}));

export const approvalRequestsRelations = relations(approvalRequests, ({one, many}) => ({
	approvalSteps: many(approvalSteps),
	user: one(users, {
		fields: [approvalRequests.requestedBy],
		references: [users.id]
	}),
	approvalRule: one(approvalRules, {
		fields: [approvalRequests.ruleId],
		references: [approvalRules.id]
	}),
	tenant: one(tenants, {
		fields: [approvalRequests.tenantId],
		references: [tenants.id]
	}),
	bids: many(bids),
}));

export const bulkRowsRelations = relations(bulkRows, ({one}) => ({
	bulkBatch: one(bulkBatches, {
		fields: [bulkRows.batchId],
		references: [bulkBatches.id]
	}),
	order: one(orders, {
		fields: [bulkRows.orderId],
		references: [orders.id]
	}),
}));

export const bulkBatchesRelations = relations(bulkBatches, ({one, many}) => ({
	bulkRows: many(bulkRows),
	user: one(users, {
		fields: [bulkBatches.createdBy],
		references: [users.id]
	}),
	file: one(files, {
		fields: [bulkBatches.sourceFileId],
		references: [files.id]
	}),
	tenant: one(tenants, {
		fields: [bulkBatches.tenantId],
		references: [tenants.id]
	}),
	orders: many(orders),
}));

export const ordersRelations = relations(orders, ({one, many}) => ({
	bulkRows: many(bulkRows),
	photos: many(photos),
	damageMarks: many(damageMarks),
	assessmentJobs: many(assessmentJobs),
	sales_orderId: many(sales, {
		relationName: "sales_orderId_orders_id"
	}),
	sales_transportOrderId: many(sales, {
		relationName: "sales_transportOrderId_orders_id"
	}),
	invoices: many(invoices),
	orderStatusHistories: many(orderStatusHistory),
	orderOffers: many(orderOffers),
	quotes: many(quotes),
	bulkBatch: one(bulkBatches, {
		fields: [orders.bulkBatchId],
		references: [bulkBatches.id]
	}),
	tenant_clientTenantId: one(tenants, {
		fields: [orders.clientTenantId],
		references: [tenants.id],
		relationName: "orders_clientTenantId_tenants_id"
	}),
	costCentre: one(costCentres, {
		fields: [orders.costCentreId],
		references: [costCentres.id]
	}),
	user_createdBy: one(users, {
		fields: [orders.createdBy],
		references: [users.id],
		relationName: "orders_createdBy_users_id"
	}),
	user_customerUserId: one(users, {
		fields: [orders.customerUserId],
		references: [users.id],
		relationName: "orders_customerUserId_users_id"
	}),
	providerCustomer: one(providerCustomers, {
		fields: [orders.providerCustomerId],
		references: [providerCustomers.id]
	}),
	tenant_providerTenantId: one(tenants, {
		fields: [orders.providerTenantId],
		references: [tenants.id],
		relationName: "orders_providerTenantId_tenants_id"
	}),
	vehicle: one(vehicles, {
		fields: [orders.vehicleId],
		references: [vehicles.id]
	}),
	transportOrders: many(transportOrders),
	transportStops: many(transportStops),
	transportAssignments: many(transportAssignments),
	storageOrders_linkedTransportOrderId: many(storageOrders, {
		relationName: "storageOrders_linkedTransportOrderId_orders_id"
	}),
	storageOrders_orderId: many(storageOrders, {
		relationName: "storageOrders_orderId_orders_id"
	}),
	intakeInspections: many(intakeInspections),
	exitRequests_linkedOrderId: many(exitRequests, {
		relationName: "exitRequests_linkedOrderId_orders_id"
	}),
	exitRequests_orderId: many(exitRequests, {
		relationName: "exitRequests_orderId_orders_id"
	}),
	ownershipTransfers: many(ownershipTransfers),
	payments: many(payments),
	claims: many(claims),
	invoiceLines: many(invoiceLines),
	settlementLines: many(settlementLines),
	refunds: many(refunds),
	trackingPoints: many(trackingPoints),
	handovers: many(handovers),
	handoverCertificates: many(handoverCertificates),
	storageRenewals: many(storageRenewals),
}));

export const photosRelations = relations(photos, ({one, many}) => ({
	file: one(files, {
		fields: [photos.fileId],
		references: [files.id]
	}),
	order: one(orders, {
		fields: [photos.orderId],
		references: [orders.id]
	}),
	transportStop: one(transportStops, {
		fields: [photos.stopId],
		references: [transportStops.id]
	}),
	user: one(users, {
		fields: [photos.takenBy],
		references: [users.id]
	}),
	vehicle: one(vehicles, {
		fields: [photos.vehicleId],
		references: [vehicles.id]
	}),
	damageMarks: many(damageMarks),
	claimEvidences: many(claimEvidence),
}));

export const transportStopsRelations = relations(transportStops, ({one, many}) => ({
	photos: many(photos),
	location: one(locations, {
		fields: [transportStops.locationId],
		references: [locations.id]
	}),
	order: one(orders, {
		fields: [transportStops.orderId],
		references: [orders.id]
	}),
	handovers: many(handovers),
}));

export const damageMarksRelations = relations(damageMarks, ({one}) => ({
	user: one(users, {
		fields: [damageMarks.createdBy],
		references: [users.id]
	}),
	order: one(orders, {
		fields: [damageMarks.orderId],
		references: [orders.id]
	}),
	photo: one(photos, {
		fields: [damageMarks.photoId],
		references: [photos.id]
	}),
	vehicle: one(vehicles, {
		fields: [damageMarks.vehicleId],
		references: [vehicles.id]
	}),
}));

export const driverInvitesRelations = relations(driverInvites, ({one}) => ({
	branch: one(branches, {
		fields: [driverInvites.branchId],
		references: [branches.id]
	}),
	user_invitedBy: one(users, {
		fields: [driverInvites.invitedBy],
		references: [users.id],
		relationName: "driverInvites_invitedBy_users_id"
	}),
	tenant: one(tenants, {
		fields: [driverInvites.tenantId],
		references: [tenants.id]
	}),
	truck: one(trucks, {
		fields: [driverInvites.truckId],
		references: [trucks.id]
	}),
	user_userId: one(users, {
		fields: [driverInvites.userId],
		references: [users.id],
		relationName: "driverInvites_userId_users_id"
	}),
}));

export const branchesRelations = relations(branches, ({one, many}) => ({
	driverInvites: many(driverInvites),
	city: one(cities, {
		fields: [branches.cityId],
		references: [cities.id]
	}),
	tenant: one(tenants, {
		fields: [branches.tenantId],
		references: [tenants.id]
	}),
	memberships: many(memberships),
	trucks: many(trucks),
	costCentres: many(costCentres),
	driverProfiles: many(driverProfiles),
}));

export const trucksRelations = relations(trucks, ({one, many}) => ({
	driverInvites: many(driverInvites),
	branch: one(branches, {
		fields: [trucks.branchId],
		references: [branches.id]
	}),
	tenant: one(tenants, {
		fields: [trucks.tenantId],
		references: [tenants.id]
	}),
	transportAssignments: many(transportAssignments),
	driverProfiles: many(driverProfiles),
}));

export const baysRelations = relations(bays, ({one, many}) => ({
	location: one(locations, {
		fields: [bays.locationId],
		references: [locations.id]
	}),
	tenant: one(tenants, {
		fields: [bays.tenantId],
		references: [tenants.id]
	}),
	storageOrders: many(storageOrders),
	intakeInspections: many(intakeInspections),
	listings: many(listings),
}));

export const locationsRelations = relations(locations, ({one, many}) => ({
	bays: many(bays),
	assessmentJobs: many(assessmentJobs),
	storageRates: many(storageRates),
	transportStops: many(transportStops),
	storageOrders: many(storageOrders),
	listings: many(listings),
	city: one(cities, {
		fields: [locations.cityId],
		references: [cities.id]
	}),
	tenant: one(tenants, {
		fields: [locations.ownerTenantId],
		references: [tenants.id]
	}),
}));

export const assessmentJobsRelations = relations(assessmentJobs, ({one, many}) => ({
	user: one(users, {
		fields: [assessmentJobs.assessorUserId],
		references: [users.id]
	}),
	location: one(locations, {
		fields: [assessmentJobs.centreLocationId],
		references: [locations.id]
	}),
	tenant_centreTenantId: one(tenants, {
		fields: [assessmentJobs.centreTenantId],
		references: [tenants.id],
		relationName: "assessmentJobs_centreTenantId_tenants_id"
	}),
	file: one(files, {
		fields: [assessmentJobs.reportFileId],
		references: [files.id]
	}),
	tenant_requestedByTenantId: one(tenants, {
		fields: [assessmentJobs.requestedByTenantId],
		references: [tenants.id],
		relationName: "assessmentJobs_requestedByTenantId_tenants_id"
	}),
	order: one(orders, {
		fields: [assessmentJobs.tripOrderId],
		references: [orders.id]
	}),
	vehicle: one(vehicles, {
		fields: [assessmentJobs.vehicleId],
		references: [vehicles.id]
	}),
	assessmentLines: many(assessmentLines),
}));

export const listingRequestsRelations = relations(listingRequests, ({one, many}) => ({
	auctionEvent: one(auctionEvents, {
		fields: [listingRequests.proposedEventId],
		references: [auctionEvents.id]
	}),
	tenant_providerTenantId: one(tenants, {
		fields: [listingRequests.providerTenantId],
		references: [tenants.id],
		relationName: "listingRequests_providerTenantId_tenants_id"
	}),
	tenant_sellerTenantId: one(tenants, {
		fields: [listingRequests.sellerTenantId],
		references: [tenants.id],
		relationName: "listingRequests_sellerTenantId_tenants_id"
	}),
	user: one(users, {
		fields: [listingRequests.sellerUserId],
		references: [users.id]
	}),
	vehicle: one(vehicles, {
		fields: [listingRequests.vehicleId],
		references: [vehicles.id]
	}),
	listings: many(listings),
}));

export const auctionEventsRelations = relations(auctionEvents, ({one, many}) => ({
	listingRequests: many(listingRequests),
	deposits: many(deposits),
	tenant: one(tenants, {
		fields: [auctionEvents.tenantId],
		references: [tenants.id]
	}),
	listings: many(listings),
}));

export const salesRelations = relations(sales, ({one, many}) => ({
	exitRequest: one(exitRequests, {
		fields: [sales.exitRequestId],
		references: [exitRequests.id]
	}),
	listing: one(listings, {
		fields: [sales.listingId],
		references: [listings.id]
	}),
	order_orderId: one(orders, {
		fields: [sales.orderId],
		references: [orders.id],
		relationName: "sales_orderId_orders_id"
	}),
	ownershipTransfer: one(ownershipTransfers, {
		fields: [sales.ownershipTransferId],
		references: [ownershipTransfers.orderId],
		relationName: "sales_ownershipTransferId_ownershipTransfers_orderId"
	}),
	bidderProfile_secondOfferBidderId: one(bidderProfiles, {
		fields: [sales.secondOfferBidderId],
		references: [bidderProfiles.id],
		relationName: "sales_secondOfferBidderId_bidderProfiles_id"
	}),
	order_transportOrderId: one(orders, {
		fields: [sales.transportOrderId],
		references: [orders.id],
		relationName: "sales_transportOrderId_orders_id"
	}),
	bidderProfile_winnerBidderId: one(bidderProfiles, {
		fields: [sales.winnerBidderId],
		references: [bidderProfiles.id],
		relationName: "sales_winnerBidderId_bidderProfiles_id"
	}),
	ownershipTransfers: many(ownershipTransfers, {
		relationName: "ownershipTransfers_saleId_sales_id"
	}),
}));

export const exitRequestsRelations = relations(exitRequests, ({one, many}) => ({
	sales: many(sales),
	user: one(users, {
		fields: [exitRequests.createdBy],
		references: [users.id]
	}),
	handover: one(handovers, {
		fields: [exitRequests.handoverId],
		references: [handovers.id]
	}),
	order_linkedOrderId: one(orders, {
		fields: [exitRequests.linkedOrderId],
		references: [orders.id],
		relationName: "exitRequests_linkedOrderId_orders_id"
	}),
	order_orderId: one(orders, {
		fields: [exitRequests.orderId],
		references: [orders.id],
		relationName: "exitRequests_orderId_orders_id"
	}),
}));

export const listingsRelations = relations(listings, ({one, many}) => ({
	sales: many(sales),
	bidFlags: many(bidFlags),
	bay: one(bays, {
		fields: [listings.bayId],
		references: [bays.id]
	}),
	auctionEvent: one(auctionEvents, {
		fields: [listings.eventId],
		references: [auctionEvents.id]
	}),
	listingRequest: one(listingRequests, {
		fields: [listings.listingRequestId],
		references: [listingRequests.id]
	}),
	location: one(locations, {
		fields: [listings.locationId],
		references: [locations.id]
	}),
	tenant_sellerTenantId: one(tenants, {
		fields: [listings.sellerTenantId],
		references: [tenants.id],
		relationName: "listings_sellerTenantId_tenants_id"
	}),
	user: one(users, {
		fields: [listings.sellerUserId],
		references: [users.id]
	}),
	tenant_tenantId: one(tenants, {
		fields: [listings.tenantId],
		references: [tenants.id],
		relationName: "listings_tenantId_tenants_id"
	}),
	vehicle: one(vehicles, {
		fields: [listings.vehicleId],
		references: [vehicles.id]
	}),
	bids: many(bids),
	auctionWatchlists: many(auctionWatchlist),
}));

export const ownershipTransfersRelations = relations(ownershipTransfers, ({one, many}) => ({
	sales: many(sales, {
		relationName: "sales_ownershipTransferId_ownershipTransfers_orderId"
	}),
	tenant_buyerTenantId: one(tenants, {
		fields: [ownershipTransfers.buyerTenantId],
		references: [tenants.id],
		relationName: "ownershipTransfers_buyerTenantId_tenants_id"
	}),
	user_buyerUserId: one(users, {
		fields: [ownershipTransfers.buyerUserId],
		references: [users.id],
		relationName: "ownershipTransfers_buyerUserId_users_id"
	}),
	order: one(orders, {
		fields: [ownershipTransfers.orderId],
		references: [orders.id]
	}),
	sale: one(sales, {
		fields: [ownershipTransfers.saleId],
		references: [sales.id],
		relationName: "ownershipTransfers_saleId_sales_id"
	}),
	tenant_sellerTenantId: one(tenants, {
		fields: [ownershipTransfers.sellerTenantId],
		references: [tenants.id],
		relationName: "ownershipTransfers_sellerTenantId_tenants_id"
	}),
	user_sellerUserId: one(users, {
		fields: [ownershipTransfers.sellerUserId],
		references: [users.id],
		relationName: "ownershipTransfers_sellerUserId_users_id"
	}),
	ownershipDocuments: many(ownershipDocuments),
}));

export const bidderProfilesRelations = relations(bidderProfiles, ({one, many}) => ({
	sales_secondOfferBidderId: many(sales, {
		relationName: "sales_secondOfferBidderId_bidderProfiles_id"
	}),
	sales_winnerBidderId: many(sales, {
		relationName: "sales_winnerBidderId_bidderProfiles_id"
	}),
	deposits: many(deposits),
	tenant: one(tenants, {
		fields: [bidderProfiles.bidderTenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [bidderProfiles.userId],
		references: [users.id]
	}),
	bids: many(bids),
}));

export const depositsRelations = relations(deposits, ({one}) => ({
	tenant: one(tenants, {
		fields: [deposits.auctionTenantId],
		references: [tenants.id]
	}),
	bidderProfile: one(bidderProfiles, {
		fields: [deposits.bidderId],
		references: [bidderProfiles.id]
	}),
	auctionEvent: one(auctionEvents, {
		fields: [deposits.eventId],
		references: [auctionEvents.id]
	}),
	payment: one(payments, {
		fields: [deposits.paymentId],
		references: [payments.id]
	}),
}));

export const paymentsRelations = relations(payments, ({one, many}) => ({
	deposits: many(deposits),
	order: one(orders, {
		fields: [payments.orderId],
		references: [orders.id]
	}),
	tenant: one(tenants, {
		fields: [payments.payerTenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [payments.payerUserId],
		references: [users.id]
	}),
	paymentMethod: one(paymentMethods, {
		fields: [payments.paymentMethodId],
		references: [paymentMethods.id]
	}),
	refunds: many(refunds),
	storageRenewals: many(storageRenewals),
}));

export const ledgerAccountsRelations = relations(ledgerAccounts, ({one, many}) => ({
	providerCustomer: one(providerCustomers, {
		fields: [ledgerAccounts.providerCustomerId],
		references: [providerCustomers.id]
	}),
	tenant: one(tenants, {
		fields: [ledgerAccounts.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [ledgerAccounts.userId],
		references: [users.id]
	}),
	ledgerEntries: many(ledgerEntries),
}));

export const invoicesRelations = relations(invoices, ({one, many}) => ({
	providerCustomer: one(providerCustomers, {
		fields: [invoices.buyerCustomerId],
		references: [providerCustomers.id]
	}),
	tenant_buyerTenantId: one(tenants, {
		fields: [invoices.buyerTenantId],
		references: [tenants.id],
		relationName: "invoices_buyerTenantId_tenants_id"
	}),
	user: one(users, {
		fields: [invoices.buyerUserId],
		references: [users.id]
	}),
	costCentre: one(costCentres, {
		fields: [invoices.costCentreId],
		references: [costCentres.id]
	}),
	invoice: one(invoices, {
		fields: [invoices.creditedInvoiceId],
		references: [invoices.id],
		relationName: "invoices_creditedInvoiceId_invoices_id"
	}),
	invoices: many(invoices, {
		relationName: "invoices_creditedInvoiceId_invoices_id"
	}),
	tenant_issuerTenantId: one(tenants, {
		fields: [invoices.issuerTenantId],
		references: [tenants.id],
		relationName: "invoices_issuerTenantId_tenants_id"
	}),
	order: one(orders, {
		fields: [invoices.orderId],
		references: [orders.id]
	}),
	file_pdfFileId: one(files, {
		fields: [invoices.pdfFileId],
		references: [files.id],
		relationName: "invoices_pdfFileId_files_id"
	}),
	file_xmlFileId: one(files, {
		fields: [invoices.xmlFileId],
		references: [files.id],
		relationName: "invoices_xmlFileId_files_id"
	}),
	invoiceLines: many(invoiceLines),
	settlements: many(settlements),
}));

export const orderStatusHistoryRelations = relations(orderStatusHistory, ({one}) => ({
	user: one(users, {
		fields: [orderStatusHistory.actorUserId],
		references: [users.id]
	}),
	order: one(orders, {
		fields: [orderStatusHistory.orderId],
		references: [orders.id]
	}),
}));

export const platformStaffRelations = relations(platformStaff, ({one}) => ({
	role: one(roles, {
		fields: [platformStaff.roleId],
		references: [roles.id]
	}),
	user: one(users, {
		fields: [platformStaff.userId],
		references: [users.id]
	}),
}));

export const rolesRelations = relations(roles, ({one, many}) => ({
	platformStaffs: many(platformStaff),
	tenant: one(tenants, {
		fields: [roles.tenantId],
		references: [tenants.id]
	}),
	memberships: many(memberships),
	rolePermissions: many(rolePermissions),
}));

export const plansRelations = relations(plans, ({many}) => ({
	tenants: many(tenants),
	planFeatures: many(planFeatures),
}));

export const sessionsRelations = relations(sessions, ({one}) => ({
	tenant: one(tenants, {
		fields: [sessions.activeTenantId],
		references: [tenants.id]
	}),
	device: one(devices, {
		fields: [sessions.deviceId],
		references: [devices.id]
	}),
	impersonationSession: one(impersonationSessions, {
		fields: [sessions.impersonationSessionId],
		references: [impersonationSessions.id]
	}),
	user: one(users, {
		fields: [sessions.userId],
		references: [users.id]
	}),
}));

export const impersonationSessionsRelations = relations(impersonationSessions, ({one, many}) => ({
	sessions: many(sessions),
	user_adminUserId: one(users, {
		fields: [impersonationSessions.adminUserId],
		references: [users.id],
		relationName: "impersonationSessions_adminUserId_users_id"
	}),
	user_approvedBy: one(users, {
		fields: [impersonationSessions.approvedBy],
		references: [users.id],
		relationName: "impersonationSessions_approvedBy_users_id"
	}),
	user_targetUserId: one(users, {
		fields: [impersonationSessions.targetUserId],
		references: [users.id],
		relationName: "impersonationSessions_targetUserId_users_id"
	}),
	tenant: one(tenants, {
		fields: [impersonationSessions.tenantId],
		references: [tenants.id]
	}),
	ticket: one(tickets, {
		fields: [impersonationSessions.ticketId],
		references: [tickets.id]
	}),
	auditEvents: many(auditEvents),
}));

export const otpChallengesRelations = relations(otpChallenges, ({one, many}) => ({
	user: one(users, {
		fields: [otpChallenges.userId],
		references: [users.id]
	}),
	handovers: many(handovers),
}));

export const passwordResetsRelations = relations(passwordResets, ({one}) => ({
	user: one(users, {
		fields: [passwordResets.userId],
		references: [users.id]
	}),
}));

export const membershipsRelations = relations(memberships, ({one}) => ({
	branch: one(branches, {
		fields: [memberships.branchId],
		references: [branches.id]
	}),
	user_invitedBy: one(users, {
		fields: [memberships.invitedBy],
		references: [users.id],
		relationName: "memberships_invitedBy_users_id"
	}),
	role: one(roles, {
		fields: [memberships.roleId],
		references: [roles.id]
	}),
	tenant: one(tenants, {
		fields: [memberships.tenantId],
		references: [tenants.id]
	}),
	user_userId: one(users, {
		fields: [memberships.userId],
		references: [users.id],
		relationName: "memberships_userId_users_id"
	}),
}));

export const apiKeysRelations = relations(apiKeys, ({one, many}) => ({
	user: one(users, {
		fields: [apiKeys.createdBy],
		references: [users.id]
	}),
	apiKey: one(apiKeys, {
		fields: [apiKeys.rotatedFrom],
		references: [apiKeys.id],
		relationName: "apiKeys_rotatedFrom_apiKeys_id"
	}),
	apiKeys: many(apiKeys, {
		relationName: "apiKeys_rotatedFrom_apiKeys_id"
	}),
	tenant: one(tenants, {
		fields: [apiKeys.tenantId],
		references: [tenants.id]
	}),
	auditEvents: many(auditEvents),
}));

export const storageRatesRelations = relations(storageRates, ({one}) => ({
	location: one(locations, {
		fields: [storageRates.locationId],
		references: [locations.id]
	}),
	tenant: one(tenants, {
		fields: [storageRates.tenantId],
		references: [tenants.id]
	}),
}));

export const storagePackagesRelations = relations(storagePackages, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [storagePackages.tenantId],
		references: [tenants.id]
	}),
	storageOrders: many(storageOrders),
}));

export const orderOffersRelations = relations(orderOffers, ({one}) => ({
	order: one(orders, {
		fields: [orderOffers.orderId],
		references: [orders.id]
	}),
	tenant: one(tenants, {
		fields: [orderOffers.providerTenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [orderOffers.respondedBy],
		references: [users.id]
	}),
}));

export const quotesRelations = relations(quotes, ({one}) => ({
	tenant_clientTenantId: one(tenants, {
		fields: [quotes.clientTenantId],
		references: [tenants.id],
		relationName: "quotes_clientTenantId_tenants_id"
	}),
	order: one(orders, {
		fields: [quotes.orderId],
		references: [orders.id]
	}),
	tenant_providerTenantId: one(tenants, {
		fields: [quotes.providerTenantId],
		references: [tenants.id],
		relationName: "quotes_providerTenantId_tenants_id"
	}),
	user: one(users, {
		fields: [quotes.requestedBy],
		references: [users.id]
	}),
}));

export const transportOrdersRelations = relations(transportOrders, ({one}) => ({
	order: one(orders, {
		fields: [transportOrders.orderId],
		references: [orders.id]
	}),
}));

export const transportAssignmentsRelations = relations(transportAssignments, ({one}) => ({
	user_assignedBy: one(users, {
		fields: [transportAssignments.assignedBy],
		references: [users.id],
		relationName: "transportAssignments_assignedBy_users_id"
	}),
	user_driverUserId: one(users, {
		fields: [transportAssignments.driverUserId],
		references: [users.id],
		relationName: "transportAssignments_driverUserId_users_id"
	}),
	order: one(orders, {
		fields: [transportAssignments.orderId],
		references: [orders.id]
	}),
	truck: one(trucks, {
		fields: [transportAssignments.truckId],
		references: [trucks.id]
	}),
}));

export const assessmentLinesRelations = relations(assessmentLines, ({one}) => ({
	assessmentJob: one(assessmentJobs, {
		fields: [assessmentLines.jobId],
		references: [assessmentJobs.id]
	}),
}));

export const storageOrdersRelations = relations(storageOrders, ({one}) => ({
	bay: one(bays, {
		fields: [storageOrders.bayId],
		references: [bays.id]
	}),
	order_linkedTransportOrderId: one(orders, {
		fields: [storageOrders.linkedTransportOrderId],
		references: [orders.id],
		relationName: "storageOrders_linkedTransportOrderId_orders_id"
	}),
	order_orderId: one(orders, {
		fields: [storageOrders.orderId],
		references: [orders.id],
		relationName: "storageOrders_orderId_orders_id"
	}),
	storagePackage: one(storagePackages, {
		fields: [storageOrders.packageId],
		references: [storagePackages.id]
	}),
	paymentMethod: one(paymentMethods, {
		fields: [storageOrders.renewPaymentMethodId],
		references: [paymentMethods.id]
	}),
	location: one(locations, {
		fields: [storageOrders.warehouseLocationId],
		references: [locations.id]
	}),
}));

export const paymentMethodsRelations = relations(paymentMethods, ({one, many}) => ({
	storageOrders: many(storageOrders),
	tenant: one(tenants, {
		fields: [paymentMethods.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [paymentMethods.userId],
		references: [users.id]
	}),
	payments: many(payments),
}));

export const auctionSettingsRelations = relations(auctionSettings, ({one}) => ({
	tenant: one(tenants, {
		fields: [auctionSettings.tenantId],
		references: [tenants.id]
	}),
}));

export const intakeInspectionsRelations = relations(intakeInspections, ({one}) => ({
	bay: one(bays, {
		fields: [intakeInspections.bayId],
		references: [bays.id]
	}),
	user: one(users, {
		fields: [intakeInspections.inspectedBy],
		references: [users.id]
	}),
	order: one(orders, {
		fields: [intakeInspections.orderId],
		references: [orders.id]
	}),
}));

export const handoversRelations = relations(handovers, ({one, many}) => ({
	exitRequests: many(exitRequests),
	user: one(users, {
		fields: [handovers.driverUserId],
		references: [users.id]
	}),
	order: one(orders, {
		fields: [handovers.orderId],
		references: [orders.id]
	}),
	otpChallenge: one(otpChallenges, {
		fields: [handovers.otpChallengeId],
		references: [otpChallenges.id]
	}),
	file: one(files, {
		fields: [handovers.signatureFileId],
		references: [files.id]
	}),
	transportStop: one(transportStops, {
		fields: [handovers.stopId],
		references: [transportStops.id]
	}),
	handoverCertificates: many(handoverCertificates),
}));

export const bidRetractionsRelations = relations(bidRetractions, ({one}) => ({
	bid: one(bids, {
		fields: [bidRetractions.bidId],
		references: [bids.id]
	}),
	user: one(users, {
		fields: [bidRetractions.byUserId],
		references: [users.id]
	}),
}));

export const bidsRelations = relations(bids, ({one, many}) => ({
	bidRetractions: many(bidRetractions),
	approvalRequest: one(approvalRequests, {
		fields: [bids.approvalRequestId],
		references: [approvalRequests.id]
	}),
	bidderProfile: one(bidderProfiles, {
		fields: [bids.bidderId],
		references: [bidderProfiles.id]
	}),
	listing: one(listings, {
		fields: [bids.listingId],
		references: [listings.id]
	}),
	user: one(users, {
		fields: [bids.placedBy],
		references: [users.id]
	}),
}));

export const bidFlagsRelations = relations(bidFlags, ({one}) => ({
	listing: one(listings, {
		fields: [bidFlags.listingId],
		references: [listings.id]
	}),
}));

export const ownershipDocTemplatesRelations = relations(ownershipDocTemplates, ({one}) => ({
	tenant: one(tenants, {
		fields: [ownershipDocTemplates.tenantId],
		references: [tenants.id]
	}),
}));

export const addressesRelations = relations(addresses, ({one}) => ({
	user: one(users, {
		fields: [addresses.userId],
		references: [users.id]
	}),
}));

export const ownershipDocumentsRelations = relations(ownershipDocuments, ({one}) => ({
	file: one(files, {
		fields: [ownershipDocuments.fileId],
		references: [files.id]
	}),
	ownershipTransfer: one(ownershipTransfers, {
		fields: [ownershipDocuments.orderId],
		references: [ownershipTransfers.orderId]
	}),
}));

export const claimsRelations = relations(claims, ({one, many}) => ({
	tenant_claimantTenantId: one(tenants, {
		fields: [claims.claimantTenantId],
		references: [tenants.id],
		relationName: "claims_claimantTenantId_tenants_id"
	}),
	user: one(users, {
		fields: [claims.claimantUserId],
		references: [users.id]
	}),
	ledgerTransaction: one(ledgerTransactions, {
		fields: [claims.holdTransactionId],
		references: [ledgerTransactions.id]
	}),
	order: one(orders, {
		fields: [claims.orderId],
		references: [orders.id]
	}),
	tenant_providerTenantId: one(tenants, {
		fields: [claims.providerTenantId],
		references: [tenants.id],
		relationName: "claims_providerTenantId_tenants_id"
	}),
	claimDecisions: many(claimDecisions),
	claimEvidences: many(claimEvidence),
}));

export const ledgerTransactionsRelations = relations(ledgerTransactions, ({one, many}) => ({
	claims: many(claims),
	ledgerEntries: many(ledgerEntries),
	user: one(users, {
		fields: [ledgerTransactions.createdBy],
		references: [users.id]
	}),
}));

export const statementsRelations = relations(statements, ({one}) => ({
	file: one(files, {
		fields: [statements.pdfFileId],
		references: [files.id]
	}),
	tenant: one(tenants, {
		fields: [statements.tenantId],
		references: [tenants.id]
	}),
}));

export const invoiceLinesRelations = relations(invoiceLines, ({one}) => ({
	invoice: one(invoices, {
		fields: [invoiceLines.invoiceId],
		references: [invoices.id]
	}),
	order: one(orders, {
		fields: [invoiceLines.orderId],
		references: [orders.id]
	}),
}));

export const settlementLinesRelations = relations(settlementLines, ({one}) => ({
	order: one(orders, {
		fields: [settlementLines.orderId],
		references: [orders.id]
	}),
	settlement: one(settlements, {
		fields: [settlementLines.settlementId],
		references: [settlements.id]
	}),
}));

export const settlementsRelations = relations(settlements, ({one, many}) => ({
	settlementLines: many(settlementLines),
	user: one(users, {
		fields: [settlements.approvedBy],
		references: [users.id]
	}),
	invoice: one(invoices, {
		fields: [settlements.feeInvoiceId],
		references: [invoices.id]
	}),
	tenant: one(tenants, {
		fields: [settlements.providerTenantId],
		references: [tenants.id]
	}),
}));

export const refundsRelations = relations(refunds, ({one}) => ({
	order: one(orders, {
		fields: [refunds.orderId],
		references: [orders.id]
	}),
	payment: one(payments, {
		fields: [refunds.paymentId],
		references: [payments.id]
	}),
	user_requestedBy: one(users, {
		fields: [refunds.requestedBy],
		references: [users.id],
		relationName: "refunds_requestedBy_users_id"
	}),
	user_userId: one(users, {
		fields: [refunds.userId],
		references: [users.id],
		relationName: "refunds_userId_users_id"
	}),
}));

export const creditAccountsRelations = relations(creditAccounts, ({one}) => ({
	user: one(users, {
		fields: [creditAccounts.approvedBy],
		references: [users.id]
	}),
	tenant: one(tenants, {
		fields: [creditAccounts.tenantId],
		references: [tenants.id]
	}),
}));

export const claimDecisionsRelations = relations(claimDecisions, ({one}) => ({
	claim: one(claims, {
		fields: [claimDecisions.claimId],
		references: [claims.id]
	}),
	user: one(users, {
		fields: [claimDecisions.decidedBy],
		references: [users.id]
	}),
}));

export const ticketsRelations = relations(tickets, ({one, many}) => ({
	user_assigneeId: one(users, {
		fields: [tickets.assigneeId],
		references: [users.id],
		relationName: "tickets_assigneeId_users_id"
	}),
	user_requesterUserId: one(users, {
		fields: [tickets.requesterUserId],
		references: [users.id],
		relationName: "tickets_requesterUserId_users_id"
	}),
	tenant: one(tenants, {
		fields: [tickets.tenantId],
		references: [tenants.id]
	}),
	ticketMessages: many(ticketMessages),
	impersonationSessions: many(impersonationSessions),
	quoteRequests: many(quoteRequests),
}));

export const ticketMessagesRelations = relations(ticketMessages, ({one}) => ({
	user: one(users, {
		fields: [ticketMessages.authorUserId],
		references: [users.id]
	}),
	ticket: one(tickets, {
		fields: [ticketMessages.ticketId],
		references: [tickets.id]
	}),
}));

export const notificationsRelations = relations(notifications, ({one}) => ({
	tenant: one(tenants, {
		fields: [notifications.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [notifications.userId],
		references: [users.id]
	}),
}));

export const claimEvidenceRelations = relations(claimEvidence, ({one}) => ({
	claim: one(claims, {
		fields: [claimEvidence.claimId],
		references: [claims.id]
	}),
	file: one(files, {
		fields: [claimEvidence.fileId],
		references: [files.id]
	}),
	photo: one(photos, {
		fields: [claimEvidence.photoId],
		references: [photos.id]
	}),
}));

export const outboundMessagesRelations = relations(outboundMessages, ({one}) => ({
	notificationTemplate: one(notificationTemplates, {
		fields: [outboundMessages.templateId],
		references: [notificationTemplates.id]
	}),
	tenant: one(tenants, {
		fields: [outboundMessages.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [outboundMessages.userId],
		references: [users.id]
	}),
}));

export const notificationTemplatesRelations = relations(notificationTemplates, ({many}) => ({
	outboundMessages: many(outboundMessages),
}));

export const moduleActivationRequestsRelations = relations(moduleActivationRequests, ({one}) => ({
	user: one(users, {
		fields: [moduleActivationRequests.reviewedBy],
		references: [users.id]
	}),
	tenant: one(tenants, {
		fields: [moduleActivationRequests.tenantId],
		references: [tenants.id]
	}),
}));

export const quoteRequestsRelations = relations(quoteRequests, ({one}) => ({
	user: one(users, {
		fields: [quoteRequests.ownerUserId],
		references: [users.id]
	}),
	file: one(files, {
		fields: [quoteRequests.quoteFileId],
		references: [files.id]
	}),
	ticket: one(tickets, {
		fields: [quoteRequests.ticketId],
		references: [tickets.id]
	}),
	tenant: one(tenants, {
		fields: [quoteRequests.wonTenantId],
		references: [tenants.id]
	}),
}));

export const approvalRulesRelations = relations(approvalRules, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [approvalRules.tenantId],
		references: [tenants.id]
	}),
	approvalRequests: many(approvalRequests),
}));

export const trackingPointsRelations = relations(trackingPoints, ({one}) => ({
	user: one(users, {
		fields: [trackingPoints.driverUserId],
		references: [users.id]
	}),
	order: one(orders, {
		fields: [trackingPoints.orderId],
		references: [orders.id]
	}),
}));

export const handoverCertificatesRelations = relations(handoverCertificates, ({one}) => ({
	handover: one(handovers, {
		fields: [handoverCertificates.handoverId],
		references: [handovers.id]
	}),
	order: one(orders, {
		fields: [handoverCertificates.orderId],
		references: [orders.id]
	}),
	file: one(files, {
		fields: [handoverCertificates.pdfFileId],
		references: [files.id]
	}),
}));

export const storageRenewalsRelations = relations(storageRenewals, ({one}) => ({
	order: one(orders, {
		fields: [storageRenewals.orderId],
		references: [orders.id]
	}),
	payment: one(payments, {
		fields: [storageRenewals.paymentId],
		references: [payments.id]
	}),
}));

export const auditEventsRelations = relations(auditEvents, ({one}) => ({
	user: one(users, {
		fields: [auditEvents.actorUserId],
		references: [users.id]
	}),
	apiKey: one(apiKeys, {
		fields: [auditEvents.apiKeyId],
		references: [apiKeys.id]
	}),
	impersonationSession: one(impersonationSessions, {
		fields: [auditEvents.impersonationSessionId],
		references: [impersonationSessions.id]
	}),
	tenant: one(tenants, {
		fields: [auditEvents.tenantId],
		references: [tenants.id]
	}),
}));

export const ledgerEntriesRelations = relations(ledgerEntries, ({one}) => ({
	ledgerAccount: one(ledgerAccounts, {
		fields: [ledgerEntries.accountId],
		references: [ledgerAccounts.id]
	}),
	ledgerTransaction: one(ledgerTransactions, {
		fields: [ledgerEntries.transactionId],
		references: [ledgerTransactions.id]
	}),
}));

export const gatewayRoutePoliciesRelations = relations(gatewayRoutePolicies, ({one}) => ({
	gatewayConnector: one(gatewayConnectors, {
		fields: [gatewayRoutePolicies.connectorKey],
		references: [gatewayConnectors.key]
	}),
}));

export const gatewayConnectorsRelations = relations(gatewayConnectors, ({many}) => ({
	gatewayRoutePolicies: many(gatewayRoutePolicies),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({one}) => ({
	permission: one(permissions, {
		fields: [rolePermissions.permissionKey],
		references: [permissions.key]
	}),
	role: one(roles, {
		fields: [rolePermissions.roleId],
		references: [roles.id]
	}),
}));

export const permissionsRelations = relations(permissions, ({many}) => ({
	rolePermissions: many(rolePermissions),
}));

export const auctionWatchlistRelations = relations(auctionWatchlist, ({one}) => ({
	listing: one(listings, {
		fields: [auctionWatchlist.listingId],
		references: [listings.id]
	}),
	user: one(users, {
		fields: [auctionWatchlist.userId],
		references: [users.id]
	}),
}));

export const notificationPrefsRelations = relations(notificationPrefs, ({one}) => ({
	user: one(users, {
		fields: [notificationPrefs.userId],
		references: [users.id]
	}),
}));

export const planFeaturesRelations = relations(planFeatures, ({one}) => ({
	feature: one(features, {
		fields: [planFeatures.featureKey],
		references: [features.key]
	}),
	plan: one(plans, {
		fields: [planFeatures.planId],
		references: [plans.id]
	}),
}));

export const addonFeaturesRelations = relations(addonFeatures, ({one}) => ({
	addon: one(addons, {
		fields: [addonFeatures.addonId],
		references: [addons.id]
	}),
	feature: one(features, {
		fields: [addonFeatures.featureKey],
		references: [features.key]
	}),
}));

export const moduleActivationsRelations = relations(moduleActivations, ({one}) => ({
	user: one(users, {
		fields: [moduleActivations.changedBy],
		references: [users.id]
	}),
	tenant: one(tenants, {
		fields: [moduleActivations.tenantId],
		references: [tenants.id]
	}),
}));

export const usageCountersRelations = relations(usageCounters, ({one}) => ({
	feature: one(features, {
		fields: [usageCounters.featureKey],
		references: [features.key]
	}),
	tenant: one(tenants, {
		fields: [usageCounters.tenantId],
		references: [tenants.id]
	}),
}));

export const driverProfilesRelations = relations(driverProfiles, ({one}) => ({
	user_approvedBy: one(users, {
		fields: [driverProfiles.approvedBy],
		references: [users.id],
		relationName: "driverProfiles_approvedBy_users_id"
	}),
	branch: one(branches, {
		fields: [driverProfiles.branchId],
		references: [branches.id]
	}),
	file_idFileId: one(files, {
		fields: [driverProfiles.idFileId],
		references: [files.id],
		relationName: "driverProfiles_idFileId_files_id"
	}),
	file_licenceFileId: one(files, {
		fields: [driverProfiles.licenceFileId],
		references: [files.id],
		relationName: "driverProfiles_licenceFileId_files_id"
	}),
	file_selfieFileId: one(files, {
		fields: [driverProfiles.selfieFileId],
		references: [files.id],
		relationName: "driverProfiles_selfieFileId_files_id"
	}),
	tenant: one(tenants, {
		fields: [driverProfiles.tenantId],
		references: [tenants.id]
	}),
	truck: one(trucks, {
		fields: [driverProfiles.truckId],
		references: [trucks.id]
	}),
	user_userId: one(users, {
		fields: [driverProfiles.userId],
		references: [users.id],
		relationName: "driverProfiles_userId_users_id"
	}),
}));
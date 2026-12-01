/** Gateway capability routes (docs/07). Feature modules call these internal
 *  routes; the gateway picks the connector per gateway_route_policies. */
export const GatewayRoute = {
  otpSend: '/v1/otp/send',
  otpVerify: '/v1/otp/verify',
  sms: '/v1/sms',
  emailSend: '/v1/email/send',
  filesPresign: '/v1/files/presign',
  filesSignGet: '/v1/files/sign-get',
  geoGeocode: '/v1/geo/geocode',
  geoReverse: '/v1/geo/reverse',
  geoRoute: '/v1/geo/route',
  geoMatrix: '/v1/geo/matrix',
  payments: '/v1/payments',
  payouts: '/v1/payouts',
  einvoiceReport: '/v1/einvoice/report',
  kybCr: '/v1/kyb/cr/{n}',
  addressVerify: '/v1/address/verify',
  identityNafath: '/v1/identity/nafath',
  push: '/v1/push',
} as const;

export type GatewayRouteValue = (typeof GatewayRoute)[keyof typeof GatewayRoute];

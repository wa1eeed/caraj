import QRCode from 'qrcode';

/** Render a scannable QR as an inline SVG string (server-side; no browser).
 *  Used for the handover certificate (verify URL) and the ZATCA tax-invoice TLV. */
export async function qrSvg(data: string, size = 108): Promise<string> {
  try {
    return await QRCode.toString(data, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 1,
      width: size,
      color: { dark: '#0E1B24', light: '#FFFFFF00' },
    });
  } catch {
    return '';
  }
}

/** OtpInput (boxes) — DriverHandover / AppSignup / AuthRecovery. 4 boxes with
 *  current/error/success states. Presentational: the screen owns input handling. */
export type OtpStatus = 'idle' | 'error' | 'success';

export function OtpBoxes({ value = '', length = 4, status = 'idle' }: { value?: string; length?: number; status?: OtpStatus }) {
  const chars = value.split('');
  const currentIndex = Math.min(chars.length, length - 1);
  return (
    <div dir="ltr" style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
      {Array.from({ length }).map((_, i) => {
        const filled = i < chars.length;
        const isCurrent = status === 'idle' && i === chars.length;
        let border = '1px solid #CFCBC0';
        let background = '#FFFFFF';
        if (status === 'error') border = '1.5px solid #D4502F';
        else if (status === 'success') {
          border = '1.5px solid #0F5C4D';
          background = '#F7FBF9';
        } else if (isCurrent || (filled && i === currentIndex)) border = '1.5px solid #0F5C4D';
        return (
          <span
            key={i}
            style={{
              width: 52,
              height: 56,
              borderRadius: 12,
              border,
              background,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: "'Readex Pro', sans-serif",
              fontSize: 24,
              fontWeight: 600,
              color: '#0E1B24',
            }}
          >
            {chars[i] ?? ''}
          </span>
        );
      })}
    </div>
  );
}

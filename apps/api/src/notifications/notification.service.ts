import { ForbiddenException, Injectable } from '@nestjs/common';
import { sql, type Transaction } from '@caraj/db';
import { DatabaseService } from '../database/database.service';
import { currentCtx } from '../database/context';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Default channels per notification event (wf-21, docs/08). */
export const NOTIFICATION_EVENTS = [
  'order.placed', 'order.accepted', 'order.en_route', 'handover.done', 'payment.captured',
  'storage.expiring', 'auction.outbid', 'auction.won', 'claim.update', 'settlement.paid', 'invoice.issued',
] as const;
const CHANNELS = ['sms', 'email', 'push'] as const;

/** In-app notifications centre + per-event channel preferences (wf-21). */
@Injectable()
export class NotificationService {
  constructor(private readonly db: DatabaseService) {}

  /** Emit an in-app notification (callers compose it inside their own transaction). */
  async emit(tx: Transaction, userId: string, event: string, title: string, body: string, link?: string, refCode?: string): Promise<void> {
    await tx.execute(sql`insert into notifications (user_id, event, title, body, link, ref_code) values (${userId}, ${event}, ${title}, ${body}, ${link ?? null}, ${refCode ?? null})`);
  }

  /** The signed-in user's inbox + unread count. */
  async inbox(): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    return this.db.worker(async (tx) => {
      const items = rows(await tx.execute(sql`select id, event, title, body, link, ref_code, read_at, created_at from notifications where user_id = ${ctx.userId} order by created_at desc limit 50`));
      const unread = Number(rows(await tx.execute(sql`select count(*)::int as n from notifications where user_id = ${ctx.userId} and read_at is null`))[0]?.n ?? 0);
      return { unread, items };
    });
  }

  async markRead(id: string): Promise<Row> {
    const ctx = currentCtx();
    await this.db.worker((tx) => tx.execute(sql`update notifications set read_at = now() where id = ${id} and user_id = ${ctx.userId} and read_at is null`));
    return { id, read: true };
  }

  async markAllRead(): Promise<Row> {
    const ctx = currentCtx();
    await this.db.worker((tx) => tx.execute(sql`update notifications set read_at = now() where user_id = ${ctx.userId} and read_at is null`));
    return { ok: true };
  }

  /** Per-event channel preferences (default on unless the user turned a channel off). */
  async prefs(): Promise<Row[]> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const saved = await this.db.worker((tx) => tx.execute(sql`select event, channel, enabled from notification_prefs where user_id = ${ctx.userId}`).then(rows));
    const map = new Map(saved.map((p) => [`${p.event}:${p.channel}`, p.enabled as boolean]));
    return NOTIFICATION_EVENTS.map((event) => ({
      event,
      channels: Object.fromEntries(CHANNELS.map((ch) => [ch, map.get(`${event}:${ch}`) ?? true])),
    }));
  }

  async setPref(event: string, channel: string, enabled: boolean): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    await this.db.worker((tx) =>
      tx.execute(sql`insert into notification_prefs (user_id, event, channel, enabled) values (${ctx.userId}, ${event}, ${channel}::channel, ${enabled}) on conflict (user_id, event, channel) do update set enabled = ${enabled}`),
    );
    return { event, channel, enabled };
  }

  /** Dev helper: generate a few sample notifications so the centre can be demoed. */
  async seedSamples(): Promise<Row> {
    const ctx = currentCtx();
    if (!ctx.userId) throw new ForbiddenException({ error: 'no_session' });
    const samples: [string, string, string, string | null, string | null][] = [
      ['order.en_route', 'سيارتك في الطريق', 'السائق سلمان في الطريق لاستلام سيارتك — يصل خلال 20 دقيقة.', '/orders', 'TR26AM02'],
      ['auction.outbid', 'تمّت المزايدة عليك', 'ارتفعت أعلى مزايدة على نيسان باترول 2021 إلى 159,000 ر.س.', '/auctions/AU26AB21', 'AU26AB21'],
      ['handover.done', 'تم تسليم سيارتك', 'صدرت شهادة التسليم HC26AA01 — المبلغ حُرّر للناقل.', '/orders', 'HC26AA01'],
      ['storage.expiring', 'باقة التخزين تنتهي قريباً', 'تنتهي باقة «مميّز» بعد 3 أيام — جدّد لتفادي الرسوم اليومية.', '/storage/ST26AC31', 'ST26AC31'],
    ];
    const userId = ctx.userId;
    await this.db.worker(async (tx) => {
      for (const [event, title, body, link, ref] of samples) await this.emit(tx, userId, event, title, body, link ?? undefined, ref ?? undefined);
    });
    return { created: samples.length };
  }
}

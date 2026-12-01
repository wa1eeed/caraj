import { Injectable } from '@nestjs/common';
import { sql } from '@caraj/db';
import { DatabaseService } from '../database/database.service';

type Row = Record<string, unknown>;
const rows = (r: unknown): Row[] => r as Row[];

/** Catalog + locations reference data (read-all RLS). Powers AdminCatalog,
 *  AdminLocations and vehicle creation. */
@Injectable()
export class CatalogService {
  constructor(private readonly db: DatabaseService) {}

  brands(): Promise<Row[]> {
    return this.db.app((tx) => tx.execute(sql`select id, name_ar, name_en from brands where active order by name_ar`).then(rows));
  }

  models(brandId: string): Promise<Row[]> {
    return this.db.app((tx) => tx.execute(sql`select id, name_ar, name_en from models where brand_id = ${brandId} and active order by name_ar`).then(rows));
  }

  trims(modelId: string): Promise<Row[]> {
    return this.db.app((tx) =>
      tx.execute(sql`select id, name, year_from, year_to, body_type, fuel, transmission from trims where model_id = ${modelId} and active order by year_to desc`).then(rows),
    );
  }

  cities(): Promise<Row[]> {
    return this.db.app((tx) => tx.execute(sql`select id, name_ar, name_en, region_ar from cities where active order by name_ar`).then(rows));
  }

  locations(cityId?: string): Promise<Row[]> {
    return this.db.app(async (tx) => {
      const filter = cityId ? sql`and l.city_id = ${cityId}` : sql``;
      return rows(
        await tx.execute(sql`
          select l.id, l.type, l.name, l.district, c.name_ar as city, l.national_address_code, l.capacity
          from locations l left join cities c on c.id = l.city_id
          where l.visible_in_order_form and l.status = 'active' ${filter}
          order by c.name_ar, l.name`),
      );
    });
  }

  /** All approved destinations for AdminLocations (incl. owner + hours + status). */
  allLocations(): Promise<Row[]> {
    return this.db.app((tx) =>
      tx
        .execute(sql`
          select l.id, l.type, l.name, l.district, c.name_ar as city, t.name as owner,
                 l.hours, l.capacity, l.status, l.visible_in_order_form
          from locations l
          left join cities c on c.id = l.city_id
          left join tenants t on t.id = l.owner_tenant_id
          order by c.name_ar, l.name`)
        .then(rows),
    );
  }
}

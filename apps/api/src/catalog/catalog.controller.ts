import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';

@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('brands')
  brands() {
    return this.catalog.brands();
  }

  @Get('models')
  models(@Query('brand') brand: string) {
    return this.catalog.models(brand);
  }

  @Get('trims')
  trims(@Query('model') model: string) {
    return this.catalog.trims(model);
  }

  @Get('cities')
  cities() {
    return this.catalog.cities();
  }

  @Get('locations')
  locations(@Query('city') city?: string) {
    return this.catalog.locations(city);
  }

  @Get('locations-admin')
  allLocations() {
    return this.catalog.allLocations();
  }
}

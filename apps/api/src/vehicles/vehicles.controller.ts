import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { VehiclesService, type VehicleInput } from './vehicles.service';

/** ClientVehicles / AppGarage / AppCarFile (wf-03). */
@ApiTags('vehicles')
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehicles: VehiclesService) {}

  @Get()
  list() {
    return this.vehicles.list();
  }

  @Post()
  create(@Body() body: VehicleInput) {
    return this.vehicles.create(body);
  }

  @Get(':code')
  carFile(@Param('code') code: string) {
    return this.vehicles.carFile(code);
  }
}

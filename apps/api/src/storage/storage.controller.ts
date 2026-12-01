import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { StorageService, FEATURE_LIBRARY, type StorageQuoteInput, type StorageBookInput } from './storage.service';

/** Storage booking (wf-06): packages, quote, book. */
@ApiTags('storage')
@Controller('storage')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  @Get('features')
  features() {
    return FEATURE_LIBRARY;
  }

  @Get('packages')
  packages(@Query('provider') provider?: string) {
    return this.storage.packages(provider);
  }

  @Get('my-packages')
  myPackages() {
    return this.storage.myPackages();
  }

  @Post('quote')
  quote(@Body() body: StorageQuoteInput) {
    return this.storage.quote(body);
  }

  @Post('book')
  book(@Body() body: StorageBookInput) {
    return this.storage.book(body);
  }
}

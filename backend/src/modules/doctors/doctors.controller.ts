import { Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import type { AuthUser } from '../../common/types';
import { ApiZodBody, ApiZodQuery, CurrentUser, RequirePermissions, ZodBody, ZodQuery } from '../../decorators';
import { patchOf } from '../../utils';
import { DoctorDto, DoctorPaymentsQuery, DoctorQuery, DoctorsService } from './doctors.service';

const PartialDoctor = patchOf(DoctorDto);

@ApiTags('Doctors')
@ApiBearerAuth()
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctors: DoctorsService) {}

  @Get()
  @RequirePermissions('doctors.read')
  @ApiZodQuery(DoctorQuery)
  list(@ZodQuery(DoctorQuery) q: z.infer<typeof DoctorQuery>) {
    return this.doctors.list(q);
  }

  @Get(':id')
  @RequirePermissions('doctors.read')
  stats(@Param('id') id: string) {
    return this.doctors.stats(id);
  }

  /** Doctor's payment (commission) for a month or any date range: totals, per month, per order. */
  @Get(':id/payments')
  @RequirePermissions('doctors.read', 'billing.read')
  @ApiZodQuery(DoctorPaymentsQuery)
  payments(@Param('id') id: string, @ZodQuery(DoctorPaymentsQuery) q: z.infer<typeof DoctorPaymentsQuery>) {
    return this.doctors.payments(id, q);
  }

  @Post()
  @RequirePermissions('doctors.write')
  @ApiZodBody(DoctorDto)
  create(@ZodBody(DoctorDto) dto: z.infer<typeof DoctorDto>, @CurrentUser() user: AuthUser) {
    return this.doctors.create(dto, user);
  }

  @Patch(':id')
  @RequirePermissions('doctors.write')
  @ApiZodBody(PartialDoctor)
  update(@Param('id') id: string, @ZodBody(PartialDoctor) dto: z.infer<typeof PartialDoctor>, @CurrentUser() user: AuthUser) {
    return this.doctors.update(id, dto, user);
  }
}

import {
  BadRequestException, Body, Controller, Delete, Get, NotFoundException,
  Param, ParseIntPipe, Post, Put, UseGuards,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { PROFILE_FIELDS, RESOURCES, ResourceName, pick } from './resources';

type Delegate = {
  findMany: (a: unknown) => Promise<unknown>;
  create: (a: unknown) => Promise<unknown>;
  update: (a: unknown) => Promise<unknown>;
  delete: (a: unknown) => Promise<unknown>;
};

@UseGuards(JwtAuthGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('profile')
  getProfile() {
    return this.prisma.profile.findUnique({ where: { id: 1 } });
  }

  @Put('profile')
  putProfile(@Body() body: Record<string, unknown>) {
    const data = pick(body, PROFILE_FIELDS) as Prisma.ProfileUncheckedCreateInput;
    return this.run(() =>
      this.prisma.profile.upsert({ where: { id: 1 }, update: data, create: { ...data, id: 1 } }),
    );
  }

  @Get(':resource')
  list(@Param('resource') resource: string) {
    return this.delegate(resource).findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] });
  }

  @Post(':resource')
  create(@Param('resource') resource: string, @Body() body: Record<string, unknown>) {
    const { fields } = this.def(resource);
    return this.run(() => this.delegate(resource).create({ data: pick(body, fields) }));
  }

  @Put(':resource/:id')
  update(
    @Param('resource') resource: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
  ) {
    const { fields } = this.def(resource);
    return this.run(() =>
      this.delegate(resource).update({ where: { id }, data: pick(body, fields) }),
    );
  }

  @Delete(':resource/:id')
  remove(@Param('resource') resource: string, @Param('id', ParseIntPipe) id: number) {
    return this.run(() => this.delegate(resource).delete({ where: { id } }));
  }

  private def(resource: string) {
    if (!Object.hasOwn(RESOURCES, resource)) {
      throw new NotFoundException(`Resource tidak dikenal: ${resource}`);
    }
    return RESOURCES[resource as ResourceName];
  }

  // Delegate Prisma dipilih dinamis; tipenya dilonggarkan karena modelnya beragam.
  private delegate(resource: string) {
    const { model } = this.def(resource);
    return this.prisma[model] as unknown as Delegate;
  }

  private async run<T>(fn: () => Promise<T>) {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientValidationError) {
        throw new BadRequestException('Data tidak valid');
      }
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
        throw new NotFoundException('Data tidak ditemukan');
      }
      throw e;
    }
  }
}

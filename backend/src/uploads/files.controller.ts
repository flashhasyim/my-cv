import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { existsSync } from 'fs';
import { join } from 'path';
import { assetBaseUrl } from './asset-url';
import { uploadDir } from './local-files';

/** Akses baca publik untuk file upload: dari disk, atau dialihkan ke CloudFront/S3. */
@SkipThrottle()
@Controller('uploads')
export class FilesController {
  constructor(private readonly config: ConfigService) {}

  @Get(':name')
  get(@Param('name') name: string, @Res() res: Response) {
    if (!/^[\w-]+\.\w+$/.test(name)) throw new NotFoundException();
    const root = uploadDir(this.config);
    if (existsSync(join(root, name))) {
      // Nama file unik per upload, jadi aman di-cache lama.
      return res.sendFile(name, { root, maxAge: '30d', immutable: true });
    }
    const base = assetBaseUrl(this.config);
    if (!base) throw new NotFoundException();
    return res.redirect(`${base}/uploads/${name}`);
  }
}

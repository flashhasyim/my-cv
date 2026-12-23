import {
  BadRequestException,
  Body,
  Controller,
  Param,
  PayloadTooLargeException,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import { createWriteStream } from 'fs';
import { mkdir, rm } from 'fs/promises';
import { join } from 'path';
import { Transform } from 'stream';
import { pipeline } from 'stream/promises';
import type { Request } from 'express';
import { IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FILE_NAME, MAX_LOCAL_BYTES, uploadDir } from './local-files';

class PresignDto {
  @IsString() filename!: string;
  @IsString() contentType!: string;
}

// Ekstensi ditentukan dari tipe file, bukan dari nama file kiriman pengguna.
const EXTENSIONS = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['application/pdf', 'pdf'],
]);

@UseGuards(JwtAuthGuard)
@Controller('admin/uploads')
export class UploadsController {
  private readonly s3: S3Client;

  constructor(private readonly config: ConfigService) {
    // Kredensial diambil otomatis dari IAM Role EC2 (atau env/profile saat dev).
    // WHEN_REQUIRED: tanpa ini SDK baru menyisipkan checksum body kosong ke presigned URL,
    // sehingga upload dari browser ditolak S3 (checksum tidak cocok dengan file asli).
    this.s3 = new S3Client({
      region: config.getOrThrow<string>('AWS_REGION'),
      requestChecksumCalculation: 'WHEN_REQUIRED',
    });
  }

  /**
   * Browser meng-upload (PUT) ke `uploadUrl`, lalu menyimpan `key` ke data CV.
   * S3_BUCKET terisi: langsung ke S3. S3_BUCKET kosong: disimpan di disk backend.
   */
  @Post('presign')
  async presign(@Body() dto: PresignDto) {
    const ext = EXTENSIONS.get(dto.contentType);
    if (!ext) throw new BadRequestException('Tipe file tidak diizinkan');
    const name = `${randomUUID()}.${ext}`;

    const bucket = this.config.get<string>('S3_BUCKET');
    if (!bucket) {
      return {
        uploadUrl: `/api/admin/uploads/files/${name}`,
        key: `/api/uploads/${name}`,
        maxBytes: MAX_LOCAL_BYTES,
      };
    }

    const key = `uploads/${name}`;
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: dto.contentType,
    });
    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 });
    return { uploadUrl, key };
  }

  /** Penyimpanan lokal: body mentah file ditulis ke UPLOAD_DIR. */
  @Put('files/:name')
  async store(@Param('name') name: string, @Req() req: Request) {
    // Upload yang ditolak di tengah jalan memutus soket; tanpa ini proxy memakai ulang
    // koneksi yang sudah mati dan request berikutnya gagal (ECONNRESET).
    req.res?.setHeader('Connection', 'close');
    if (this.config.get<string>('S3_BUCKET')) {
      throw new BadRequestException('Penyimpanan lokal tidak aktif');
    }
    const type = req.headers['content-type'] ?? '';
    if (!FILE_NAME.test(name) || !name.endsWith(`.${EXTENSIONS.get(type)}`)) {
      throw new BadRequestException('Nama atau tipe file tidak valid');
    }
    if (Number(req.headers['content-length'] ?? 0) > MAX_LOCAL_BYTES) {
      throw new PayloadTooLargeException('Ukuran file terlalu besar');
    }

    const dir = uploadDir(this.config);
    await mkdir(dir, { recursive: true });
    const path = join(dir, name);
    let size = 0;
    const limit = new Transform({
      transform(chunk: Buffer, _enc, done) {
        size += chunk.length;
        if (size > MAX_LOCAL_BYTES) done(new PayloadTooLargeException('Ukuran file terlalu besar'));
        else done(null, chunk);
      },
    });
    try {
      // wx: gagal bila file sudah ada, jadi file lama tidak bisa tertimpa.
      await pipeline(req, limit, createWriteStream(path, { flags: 'wx' }));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EEXIST') {
        throw new BadRequestException('File sudah ada');
      }
      await rm(path, { force: true });
      throw e;
    }
    return { size };
  }
}

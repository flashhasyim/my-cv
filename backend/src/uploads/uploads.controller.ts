import { BadRequestException, Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import { IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

class PresignDto {
  @IsString() filename!: string;
  @IsString() contentType!: string;
}

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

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

  /** Browser meng-upload langsung ke S3 lewat URL ini (PUT), lalu menyimpan `key` ke data CV. */
  @Post('presign')
  async presign(@Body() dto: PresignDto) {
    if (!ALLOWED.has(dto.contentType)) throw new BadRequestException('Tipe file tidak diizinkan');
    const ext = dto.filename.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const key = `uploads/${randomUUID()}.${ext}`;
    const command = new PutObjectCommand({
      Bucket: this.config.getOrThrow<string>('S3_BUCKET'),
      Key: key,
      ContentType: dto.contentType,
    });
    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 });
    return { uploadUrl, key };
  }
}

import { ConfigService } from '@nestjs/config';
import { resolve } from 'path';

export const MAX_LOCAL_BYTES = 10 * 1024 * 1024;

/** <uuid>.<ext>; juga mencegah path traversal. */
export const FILE_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/;

export const uploadDir = (config: ConfigService) =>
  resolve(config.get<string>('UPLOAD_DIR') || 'uploads');

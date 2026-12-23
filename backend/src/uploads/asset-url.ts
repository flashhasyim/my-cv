import { ConfigService } from '@nestjs/config';

/** Toleran terhadap env tanpa skema (d123.cloudfront.net) atau dengan trailing slash. */
export function assetBaseUrl(config: ConfigService) {
  const raw = (config.get<string>('ASSET_BASE_URL') ?? '').replace(/\/+$/, '');
  return raw && !/^https?:\/\//.test(raw) ? `https://${raw}` : raw;
}

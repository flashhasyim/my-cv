/**
 * Upload gambar dari prisma/seed-images/<folder>/ dan pasang sebagai screenshot project.
 *   npm run db:seed:screenshots               lewati project yang galerinya sudah diisi
 *   npm run db:seed:screenshots -- --force    ganti galeri yang sudah ada
 * Urutan tampil = urutan nama file (01-..., 02-...). Aman dijalankan berulang.
 */
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';
import { existsSync } from 'fs';
import { mkdir, readdir, readFile, writeFile } from 'fs/promises';
import { extname, join, resolve } from 'path';

// Di Docker env sudah diisi compose; di luar Docker dibaca dari backend/.env.
if (existsSync('.env')) process.loadEnvFile('.env');

// Folder gambar -> titleEn project
const PROJECTS: Record<string, string> = {
  aisits: 'AISITS — AIS Vessel Tracking System',
  'cs-agent': 'AI Customer Service Agent & Chat Dashboard',
  muatmuat: 'muatmuat & MuatParts E-commerce',
};

const TYPES: Record<string, [ext: string, contentType: string]> = {
  '.jpg': ['jpg', 'image/jpeg'],
  '.jpeg': ['jpg', 'image/jpeg'],
  '.png': ['png', 'image/png'],
  '.webp': ['webp', 'image/webp'],
};

const SOURCE = join(__dirname, 'seed-images');
const force = process.argv.includes('--force');
const bucket = process.env.S3_BUCKET;
const uploadDir = resolve(process.env.UPLOAD_DIR || 'uploads');
const s3 = bucket ? new S3Client({ region: process.env.AWS_REGION }) : null;
const prisma = new PrismaClient();

/** Simpan file dan kembalikan key-nya, dengan format yang sama seperti upload dari panel admin. */
async function upload(path: string): Promise<string> {
  const [ext, contentType] = TYPES[extname(path).toLowerCase()];
  const body = await readFile(path);
  // Nama dari isi file: gambar yang sama selalu menghasilkan key yang sama, jadi tidak menumpuk.
  const h = createHash('sha256').update(body).digest('hex');
  const id = [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20, 32)];
  const name = `${id.join('-')}.${ext}`;

  if (s3) {
    const key = `uploads/${name}`;
    await s3.send(
      new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }),
    );
    return key;
  }
  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, name), body);
  return `/api/uploads/${name}`;
}

async function main() {
  console.log(`Penyimpanan: ${bucket ? `S3 (${bucket})` : uploadDir}`);
  for (const [folder, titleEn] of Object.entries(PROJECTS)) {
    const dir = join(SOURCE, folder);
    const files = existsSync(dir)
      ? (await readdir(dir)).filter((f) => extname(f).toLowerCase() in TYPES).sort()
      : [];
    if (files.length === 0) {
      console.log(`- ${folder}: dilewati, tidak ada gambar di ${dir}`);
      continue;
    }
    const project = await prisma.project.findFirst({ where: { titleEn } });
    if (!project) {
      console.log(`- ${folder}: dilewati, project "${titleEn}" tidak ditemukan`);
      continue;
    }
    // "/projects/..." adalah path statis lama yang memang harus diganti.
    const custom = project.screenshots.some((k) => !k.startsWith('/projects/'));
    if (custom && !force) {
      console.log(`- ${folder}: dilewati, galeri sudah diisi (pakai --force untuk mengganti)`);
      continue;
    }
    const screenshots: string[] = [];
    for (const f of files) screenshots.push(await upload(join(dir, f)));
    await prisma.project.update({ where: { id: project.id }, data: { screenshots } });
    console.log(`- ${folder}: ${screenshots.length} gambar dipasang`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

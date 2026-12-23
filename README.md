# CV Pribadi — Nur Hasyim Harianto

Situs CV dua bahasa (`/en`, `/id`) dengan panel admin (`/admin`).

| Bagian | Teknologi |
|---|---|
| `frontend/` | Next.js 16 (App Router), Tailwind |
| `backend/` | NestJS 11, Prisma 6, JWT |
| Database | PostgreSQL (Docker saat dev, Amazon RDS di produksi) |
| Aset | Amazon S3 (upload langsung dari browser lewat presigned URL) |

## Development

```bash
docker compose up -d db                     # Postgres lokal

cd backend
cp .env.example .env                        # lalu isi JWT_SECRET, ADMIN_*, S3_*
npm install
npx prisma migrate dev                      # buat tabel
npx prisma db seed                          # isi data dari CV + buat akun admin
npm run start:dev                           # http://localhost:4000/api

cd ../frontend
npm install
npm run dev                                 # http://localhost:3000  (/api diteruskan ke :4000)
```

Panel admin: http://localhost:3000/admin (email/password dari `ADMIN_EMAIL`/`ADMIN_PASSWORD`).

## Menjalankan semuanya dengan Docker

```bash
cp backend/.env.example backend/.env        # lalu isi JWT_SECRET, ADMIN_*, S3_*
docker compose up -d --build                # http://localhost:3001 (ganti port: WEB_PORT=8080)
docker compose logs -f                      # lihat log
docker compose down                         # berhenti; data tetap ada di volume pgdata
```

Migrasi dan seed berjalan otomatis lewat service `migrate`. Selama `S3_BUCKET` kosong, file yang diunggah
dari panel admin disimpan di volume `uploads` (maks. 10 MB per file). Kalau `S3_BUCKET` diisi, upload
langsung ke S3 dan `http://localhost:3001` harus ada di `AllowedOrigins` pada CORS bucket.

### Seeder screenshot project

Taruh gambar di `backend/prisma/seed-images/{aisits,cs-agent,muatmuat}/` (ikut git, jadi sensor dulu data sensitif; tampil urut nama file), lalu:

```bash
docker compose run --rm seed-screenshots               # dengan Docker
cd backend && npm run db:seed:screenshots              # tanpa Docker
```

Galeri yang sudah diisi lewat panel admin dilewati; tambahkan `-- --force` di akhir perintah untuk menggantinya.

## Menyiapkan AWS

1. **S3**: buat bucket (Block Public Access tetap aktif), pasang CloudFront dengan Origin Access Control,
   isi `ASSET_BASE_URL` dengan domain CloudFront. Tambahkan CORS pada bucket agar browser boleh `PUT`:
   `AllowedOrigins: [https://domain-anda]`, `AllowedMethods: [PUT]`, `AllowedHeaders: [*]`.
2. **IAM Role untuk EC2**: izinkan `s3:PutObject` pada `arn:aws:s3:::BUCKET/uploads/*`. Tidak perlu access key.
3. **RDS PostgreSQL**: security group hanya menerima port 5432 dari security group EC2.
   Isi `DATABASE_URL` di `backend/.env` (tambahkan `?sslmode=require`).
4. **EC2** (Ubuntu): buka port 80/443 saja (22 dibatasi ke IP Anda), pasang Node 24, Nginx, PM2, Certbot.

## Deploy di EC2

```bash
git clone <repo> && cd my-cv
cd backend  && npm ci && npx prisma migrate deploy && npx prisma db seed && npm run build && cd ..
cd frontend && npm ci && npm run build && cd ..
pm2 start deploy/ecosystem.config.cjs && pm2 save
sudo cp deploy/nginx.conf /etc/nginx/sites-available/my-cv   # edit domain, lalu aktifkan + certbot
```

Update berikutnya: `git pull`, ulangi build, lalu `pm2 reload all`.

## Catatan keamanan

- Ganti `JWT_SECRET` dan password admin sebelum produksi; `.env` tidak boleh di-commit.
- Token admin disimpan di `localStorage`; cukup untuk situs satu admin, tapi jangan menampilkan konten
  pengguna lain tanpa sanitasi (XSS).
- Login dibatasi 5 percobaan/menit/IP; seluruh API dibatasi 120 request/menit/IP.

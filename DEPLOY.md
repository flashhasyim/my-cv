# Panduan Deploy ke AWS (EC2 + RDS + S3 + CloudFront)

Panduan ini membawa proyek dari komputer lokal sampai situs CV live di domain sendiri dengan HTTPS.
Ikuti urut dari Bagian 1. Tiap bagian diakhiri **Cek** supaya Anda tahu bagian itu benar sebelum lanjut.

## Daftar isi

1. [Gambaran arsitektur](#1-gambaran-arsitektur)
2. [Prasyarat](#2-prasyarat)
3. [Push kode ke GitHub](#3-push-kode-ke-github)
4. [S3 + CloudFront (aset)](#4-s3--cloudfront-aset)
5. [IAM Role untuk EC2](#5-iam-role-untuk-ec2)
6. [Buat EC2](#6-buat-ec2)
7. [Buat RDS PostgreSQL](#7-buat-rds-postgresql)
8. [Siapkan server](#8-siapkan-server)
9. [Ambil kode dan isi `.env`](#9-ambil-kode-dan-isi-env)
10. [Siapkan database](#10-siapkan-database)
11. [Build dan jalankan aplikasi](#11-build-dan-jalankan-aplikasi)
12. [Nginx](#12-nginx)
13. [Domain dan HTTPS](#13-domain-dan-https)
14. [Perbarui CORS S3](#14-perbarui-cors-s3)
15. [Uji akhir](#15-uji-akhir)
16. [Update berikutnya](#16-update-berikutnya)
17. [Backup](#17-backup)
18. [Checklist keamanan](#18-checklist-keamanan)
19. [Troubleshooting](#19-troubleshooting)

---

## 1. Gambaran arsitektur

```
Browser ──HTTPS──► Nginx (EC2, port 80/443)
                     ├─ /api/*  ──► NestJS  (127.0.0.1:4000) ──► RDS PostgreSQL
                     └─ /*      ──► Next.js (127.0.0.1:3000) ──► (panggil NestJS untuk data CV)

Browser ──PUT (presigned URL)──► S3                  (upload foto/PDF dari panel admin)
Browser ◄──GET──────────────── CloudFront ◄── S3     (tampil foto/PDF di situs)
```

- Hanya Nginx yang terbuka ke internet. NestJS dan Next.js hanya mendengarkan di `127.0.0.1`.
- RDS tidak bisa diakses dari internet; hanya EC2 yang boleh terhubung.
- File upload tidak lewat server. Browser mengunggah langsung ke S3 memakai URL sementara (5 menit).
- Server memakai **IAM Role**, jadi tidak ada access key AWS di server.

## 2. Prasyarat

- Akun AWS dengan akses ke EC2, RDS, S3, CloudFront, dan IAM.
- Region yang dipakai di panduan ini: **ap-southeast-1 (Singapore)**. Pakai region yang sama untuk semua layanan.
- Domain yang bisa Anda atur DNS-nya (opsional untuk uji awal, wajib untuk HTTPS).
- Akun GitHub dan Git terpasang di komputer lokal.
- Aplikasi sudah jalan di lokal (`README.md` bagian Development).

## 3. Push kode ke GitHub

Dari komputer lokal, di folder `my-cv`:

```bash
git status                       # pastikan TIDAK ada backend/.env di daftar
git add -A
git commit -m "CV website: NestJS + Next.js + Prisma"
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

> `backend/.env` dan `frontend/.env*` sudah di-gitignore. Jangan pernah meng-commit file `.env` yang berisi rahasia.

Kalau repo **private**, server butuh cara untuk `git clone`. Paling mudah: buat *deploy key* (Settings repo → Deploy keys) dari kunci SSH server (lihat Bagian 9).

**Cek:** repo tampil di GitHub dan tidak ada file `.env` di dalamnya.

## 4. S3 + CloudFront (aset)

Bagian ini mungkin sudah Anda kerjakan saat development. Gunakan bagian ini untuk memeriksa.

### 4.1 Bucket S3

- S3 → **Create bucket**, region `ap-southeast-1`.
- **Block all public access: tetap aktif.** Bucket tetap privat; akses baca hanya lewat CloudFront.

### 4.2 CloudFront

- CloudFront → **Create distribution**, origin = bucket S3 tadi (endpoint S3 biasa, bukan *static website endpoint*).
- **Origin access: Origin access control settings (recommended)**, pilih atau buat OAC dengan **Signing behavior: Sign requests**.
- **Origin path: kosongkan.** Backend menyimpan file sebagai `uploads/<uuid>.<ext>` di akar bucket. Kalau origin path diisi (misalnya `/dev`), CloudFront akan mencari `dev/uploads/...` dan menghasilkan **403 Access Denied**.
- Catat **domain** (`dxxxx.cloudfront.net`) dan **ID distribution** (`E...`).

### 4.3 Bucket policy

S3 → bucket → **Permissions** → **Bucket policy** (ganti nama bucket, akun, dan ID distribution):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "AllowCloudFrontServicePrincipal",
    "Effect": "Allow",
    "Principal": { "Service": "cloudfront.amazonaws.com" },
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::NAMA-BUCKET/*",
    "Condition": {
      "ArnLike": {
        "AWS:SourceArn": "arn:aws:cloudfront::ID-AKUN:distribution/ID-DISTRIBUSI"
      }
    }
  }]
}
```

`Resource` harus berakhiran `/*`. Menyalin policy dari banner di halaman edit origin CloudFront juga bisa.

### 4.4 CORS bucket

S3 → bucket → **Permissions** → **Cross-origin resource sharing (CORS)**. Untuk sementara biarkan origin development; origin produksi ditambahkan di [Bagian 14](#14-perbarui-cors-s3).

```json
[{
  "AllowedOrigins": ["http://localhost:3000"],
  "AllowedMethods": ["PUT"],
  "AllowedHeaders": ["*"]
}]
```

**Cek:** file di bucket bisa dibuka lewat `https://dxxxx.cloudfront.net/uploads/<nama-file>`. Kalau 403, lihat [Troubleshooting](#19-troubleshooting).

## 5. IAM Role untuk EC2

Server akan mengunggah ke S3 memakai role, bukan access key.

1. **IAM → Policies → Create policy → JSON**:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": ["s3:PutObject"],
       "Resource": "arn:aws:s3:::NAMA-BUCKET/uploads/*"
     }]
   }
   ```
   Beri nama `my-cv-s3-upload`.
2. **IAM → Roles → Create role** → *Trusted entity*: **AWS service** → use case **EC2**.
3. Lampirkan policy `my-cv-s3-upload`, beri nama role `my-cv-ec2-role`.

**Cek:** role `my-cv-ec2-role` ada dan policy terlampir.

## 6. Buat EC2

### 6.1 Launch instance

- **AMI:** Ubuntu Server 24.04 LTS.
- **Tipe:** `t3.small` (2 GB RAM). Tipe 1 GB sering kehabisan memori saat `next build`.
- **Storage:** 20 GB (gp3) sudah cukup.
- **Key pair:** buat baru (`.pem`) dan simpan aman. Tanpa ini Anda tidak bisa SSH.
- **IAM instance profile** (Advanced details): pilih `my-cv-ec2-role`.

### 6.2 Security group EC2

| Port | Sumber | Keterangan |
|---|---|---|
| 22 | **IP Anda saja** (`My IP`) | SSH |
| 80 | 0.0.0.0/0 | HTTP (dibutuhkan juga oleh Certbot) |
| 443 | 0.0.0.0/0 | HTTPS |

Jangan buka port 3000, 4000, atau 5432.

### 6.3 Elastic IP

EC2 → **Elastic IPs** → **Allocate** → **Associate** ke instance. Tanpa ini IP publik berubah setiap instance di-stop/start, dan DNS Anda akan menunjuk ke alamat yang salah. Catat IP-nya.

### 6.4 Masuk lewat SSH

```bash
chmod 400 kunci-anda.pem            # Linux/macOS; di Windows cukup pastikan hanya Anda yang punya akses
ssh -i kunci-anda.pem ubuntu@<ELASTIC-IP>
```

### 6.5 Tambahkan swap 2 GB (jaring pengaman untuk build)

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

**Cek:** baris `Swap:` pada `free -h` menunjukkan sekitar `2.0Gi`.

## 7. Buat RDS PostgreSQL

### 7.1 Buat database

- **RDS → Create database** → **Standard create** → engine **PostgreSQL** (versi 16).
- Template **Free tier** atau **Dev/Test**, kelas instance kecil (`db.t4g.micro` / `db.t3.micro`).
- **Master username** `postgres`, atur master password sendiri (**Self managed**) dan simpan.
  Kalau memilih *Managed in AWS Secrets Manager*, password ada di Secrets Manager (secret berawalan `rds!`).
- **Public access: No.**
- **Connectivity → Compute resource: Connect to an EC2 compute resource**, pilih EC2 dari Bagian 6.
  AWS akan membuat security group otomatis sehingga RDS hanya menerima port 5432 dari EC2 itu.
  Kalau EC2 belum dibuat, pilih *Don't connect* dan sambungkan nanti lewat **Actions → Set up EC2 connection**.

> **Aurora:** kalau yang dibuat Aurora PostgreSQL (nama seperti `database-1-instance-1`), pakai **cluster endpoint**
> (`database-1.cluster-xxxx.ap-southeast-1.rds.amazonaws.com`), bukan endpoint instance.

### 7.2 Catat endpoint

RDS → database → tab **Connectivity & security** → **Endpoint**. Contoh: `xxxx.cf2m6akuswwv.ap-southeast-1.rds.amazonaws.com`.

> **Jangan memakai IAM database authentication untuk aplikasi.** Token IAM kedaluwarsa dalam 15 menit,
> sedangkan Prisma memakai satu password tetap. Aplikasi memakai user + password biasa (Bagian 10).

**Cek:** status database **Available** dan Anda punya endpoint serta password master.

## 8. Siapkan server

Di EC2 (SSH):

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx git certbot python3-certbot-nginx postgresql-client
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm i -g pm2
```

**Cek:**

```bash
node -v      # v24.x
nginx -v
pm2 -v
psql --version
```

## 9. Ambil kode dan isi `.env`

### 9.1 Clone

Repo publik:

```bash
git clone https://github.com/<user>/<repo>.git my-cv
```

Repo private (pakai deploy key):

```bash
ssh-keygen -t ed25519 -C "ec2-deploy" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub        # salin, tambahkan di GitHub: Repo → Settings → Deploy keys (read-only)
git clone git@github.com:<user>/<repo>.git my-cv
```

### 9.2 Isi `backend/.env`

```bash
cd ~/my-cv
cp backend/.env.example backend/.env
chmod 600 backend/.env
nano backend/.env
```

Isi seperti ini (ganti semua nilai di dalam `< >`):

```env
DATABASE_URL="postgresql://cvapp:<PASSWORD-DB-APP>@<ENDPOINT-RDS>:5432/cv?sslmode=require"
JWT_SECRET="<string-acak-panjang>"
PORT=4000

AWS_REGION="ap-southeast-1"
S3_BUCKET="<nama-bucket>"
ASSET_BASE_URL="https://<dxxxx>.cloudfront.net"

ADMIN_EMAIL="<email-admin>"
ADMIN_PASSWORD="<password-admin-kuat>"
```

Hal yang penting:

- **Hapus** baris `AWS_ACCESS_KEY_ID` dan `AWS_SECRET_ACCESS_KEY` (atau jangan isi). Dengan begitu SDK memakai IAM Role EC2.
- `JWT_SECRET`: buat dengan `openssl rand -base64 48`. Nilainya **harus berbeda** dari yang di lokal.
- `ASSET_BASE_URL`: tulis lengkap dengan `https://`, tanpa garis miring di akhir.
- `CORS_ORIGIN` tidak perlu diisi: browser memanggil `/api` di domain yang sama lewat Nginx.
- `DATABASE_URL`: pakai huruf dan angka saja pada password agar tidak perlu di-encode. Jika ada karakter khusus (`@ : / ? #`), encode dengan URL-encoding.

**Cek:** `ls -l backend/.env` menunjukkan izin `-rw-------`.

## 10. Siapkan database

Masuk sebagai master, lalu buat user dan database khusus aplikasi (jangan pakai superuser `postgres` untuk aplikasi):

```bash
export RDSHOST="<ENDPOINT-RDS>"
psql "host=$RDSHOST port=5432 dbname=postgres user=postgres sslmode=require"
```

Masukkan password master. Di prompt `psql`:

```sql
CREATE USER cvapp WITH PASSWORD '<PASSWORD-DB-APP>';
GRANT cvapp TO postgres;
CREATE DATABASE cv OWNER cvapp;
\q
```

`GRANT cvapp TO postgres` diperlukan di RDS agar master boleh membuat database milik `cvapp`.

**Cek:** koneksi dengan user aplikasi berhasil.

```bash
psql "host=$RDSHOST port=5432 dbname=cv user=cvapp sslmode=require" -c "select 1"
```

Kalau timeout, security group RDS belum menerima port 5432 dari security group EC2 (lihat [Troubleshooting](#19-troubleshooting)).

## 11. Build dan jalankan aplikasi

Urutan penting: **backend dulu, nyalakan, baru build frontend**. Build frontend memanggil API untuk membaca data CV.

### 11.1 Backend

```bash
cd ~/my-cv/backend
npm ci
npx prisma migrate deploy        # buat tabel di RDS
npx prisma db seed               # isi data awal + buat akun admin
npm run build
```

`prisma db seed` hanya mengisi tabel yang masih kosong, jadi aman dijalankan ulang tanpa menimpa data hasil edit di panel admin. Perintah ini juga memperbarui password admin dari `ADMIN_PASSWORD`.

### 11.2 Jalankan API

```bash
cd ~/my-cv
pm2 start deploy/ecosystem.config.cjs --only cv-api
curl -s localhost:4000/api/cv | head -c 200      # harus menampilkan JSON profil
```

### 11.3 Frontend

```bash
cd ~/my-cv/frontend
npm ci
npm run build
```

Kalau build mati dengan pesan `Killed` atau `heap out of memory`:

```bash
NODE_OPTIONS=--max-old-space-size=1536 npm run build
```

### 11.4 Jalankan frontend dan simpan konfigurasi PM2

```bash
cd ~/my-cv
pm2 start deploy/ecosystem.config.cjs --only cv-web
pm2 save
pm2 startup                      # jalankan PERINTAH sudo yang dicetak, agar PM2 hidup lagi setelah reboot
pm2 install pm2-logrotate        # cegah log membengkak
```

**Cek:**

```bash
pm2 status                                   # cv-api dan cv-web: online
curl -sI localhost:3000/en | head -1         # HTTP/1.1 200 OK
```

## 12. Nginx

```bash
cd ~/my-cv
sudo cp deploy/nginx.conf /etc/nginx/sites-available/my-cv
# Domain di deploy/nginx.conf sudah sinaubareng.fyi. Ganti bila domain Anda berbeda.
# Pastikan Bagian 13.3 (file sertifikat) dan 13.4 (cloudflare-real-ip.conf) sudah dikerjakan.
sudo ln -s /etc/nginx/sites-available/my-cv /etc/nginx/sites-enabled/my-cv
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

**Cek:** dari komputer Anda, buka `http://<ELASTIC-IP>` (sebelum domain diatur). Halaman CV tampil.
Kalau memakai `server_name` domain dan membuka lewat IP, Nginx bisa menjawab dengan halaman default; itu normal. Lanjut ke bagian domain.

## 13. Domain dan HTTPS

Panduan ini memakai **Cloudflare** (DNS + proxy + HTTPS) untuk domain `sinaubareng.fyi`.
`deploy/nginx.conf` sudah ditulis untuk skema ini, jadi **kerjakan Bagian 13 sebelum `nginx -t` di Bagian 12**:
Nginx menolak start kalau file sertifikat yang dirujuknya belum ada.

### 13.1 DNS di Cloudflare

Cloudflare → pilih domain → **DNS → Records → Add record**:

| Tipe | Name | Content | Proxy status |
|---|---|---|---|
| A | `@` | Elastic IP | **Proxied** (awan oranye) |
| A | `www` | Elastic IP | **Proxied** |

Hapus record lama di `@` atau `www` bila ada. Pastikan nameserver domain di registrar sudah diarahkan ke
Cloudflare (Cloudflare menampilkan dua nameserver-nya saat menambahkan domain).

### 13.2 Mode SSL: Full (strict)

Cloudflare → **SSL/TLS → Overview → Configure** → pilih **Full (strict)**.

> Jangan pakai **Flexible**: lalu lintas Cloudflare ke server tanpa enkripsi, sehingga password dan token admin
> lewat internet sebagai teks biasa, dan sering memicu redirect loop.

Lalu di **SSL/TLS → Edge Certificates** aktifkan **Always Use HTTPS**.

### 13.3 Origin Certificate (pengganti Certbot)

1. Cloudflare → **SSL/TLS → Origin Server → Create Certificate**.
2. Pilih *Generate private key and CSR with Cloudflare*, **RSA (2048)**, hostname `sinaubareng.fyi` dan `*.sinaubareng.fyi`,
   masa berlaku **15 tahun** → **Create**.
3. Layar berikutnya menampilkan **Origin Certificate** dan **Private Key**. Kunci privat **hanya tampil sekali**; jangan tutup halaman sebelum selesai langkah 4.
4. Di server, simpan keduanya:
   ```bash
   sudo mkdir -p /etc/ssl/cloudflare
   sudo nano /etc/ssl/cloudflare/sinaubareng.fyi.pem     # tempel Origin Certificate
   sudo nano /etc/ssl/cloudflare/sinaubareng.fyi.key     # tempel Private Key
   sudo chown root:root /etc/ssl/cloudflare/*
   sudo chmod 644 /etc/ssl/cloudflare/sinaubareng.fyi.pem
   sudo chmod 600 /etc/ssl/cloudflare/sinaubareng.fyi.key
   ```

Sertifikat ini hanya dipercaya oleh Cloudflare, bukan browser. Kalau Anda mematikan proxy (awan abu-abu), browser akan menolaknya.
Selama proxy aktif, ini tidak masalah.

### 13.4 Pulihkan IP asli pengunjung

Karena semua request datang lewat Cloudflare, tanpa langkah ini `$remote_addr` selalu IP Cloudflare dan
**rate limit backend menghitung seluruh pengunjung sebagai satu IP**. Buat daftar IP Cloudflare terbaru:

```bash
{
  curl -s https://www.cloudflare.com/ips-v4; echo
  curl -s https://www.cloudflare.com/ips-v6; echo
} | sed '/^$/d; s/^/set_real_ip_from /; s/$/;/' | sudo tee /etc/nginx/conf.d/cloudflare-real-ip.conf
echo 'real_ip_header CF-Connecting-IP;' | sudo tee -a /etc/nginx/conf.d/cloudflare-real-ip.conf
sudo nginx -t && sudo systemctl reload nginx
```

Setelah ini lanjut ke Bagian 12 (salin `deploy/nginx.conf`, aktifkan, `nginx -t`, reload).
Daftar IP Cloudflare sesekali berubah; ulangi perintah di atas bila perlu.

### 13.5 (Opsional) Kunci port 443 hanya untuk Cloudflare

Di security group EC2, ganti sumber port 443 dari `0.0.0.0/0` menjadi daftar IP Cloudflare
(https://www.cloudflare.com/ips/). Dengan begitu server tidak bisa diakses langsung memakai IP-nya, hanya lewat Cloudflare.
Port 80 boleh tetap terbuka atau ditutup (Cloudflare memakai 443 pada mode Full strict).

**Cek:** `https://sinaubareng.fyi` terbuka dengan gembok dan mengarah ke `/en` atau `/id`;
`https://www.sinaubareng.fyi` dialihkan ke `https://sinaubareng.fyi`.

## 14. Perbarui CORS S3

Tambahkan domain produksi, jika tidak upload dari panel admin akan ditolak browser.
S3 → bucket → **Permissions** → **CORS**:

```json
[{
  "AllowedOrigins": ["https://domain-anda.com", "https://www.domain-anda.com", "http://localhost:3000"],
  "AllowedMethods": ["PUT"],
  "AllowedHeaders": ["*"]
}]
```

Hapus `http://localhost:3000` kalau tidak lagi dibutuhkan.

## 15. Uji akhir

1. `https://domain-anda.com/en` dan `/id` tampil dengan benar; tombol bahasa berfungsi.
2. `https://domain-anda.com/admin`: login dengan `ADMIN_EMAIL` dan `ADMIN_PASSWORD`.
3. Tab **Profil**: unggah foto, klik **Simpan**, muat ulang halaman publik, foto tampil (data bisa tertunda sampai 60 detik karena cache).
4. Unggah PDF CV (EN dan ID) agar tombol *Download CV* muncul.
5. `pm2 status` menunjukkan kedua proses **online**; reboot server (`sudo reboot`) lalu pastikan situs hidup kembali tanpa perintah manual.

> Data CV di database produksi dimulai dari seed awal. Data yang sudah Anda edit di lokal tidak ikut. Edit ulang lewat `/admin`, atau salin dengan `pg_dump` dari database lokal.

## 16. Update berikutnya

Dari komputer lokal: commit dan `git push`. Di server:

```bash
cd ~/my-cv && git pull

# bila backend berubah:
cd backend && npm ci && npx prisma migrate deploy && npm run build && cd ..
pm2 reload cv-api

# bila frontend berubah:
cd frontend && npm ci && npm run build && cd ..
pm2 reload cv-web
```

Jika skema Prisma berubah, buat migrasinya di lokal (`npx prisma migrate dev --name <nama>`), commit folder `backend/prisma/migrations`, lalu di server jalankan `migrate deploy`. Jangan jalankan `migrate dev` di server.

## 17. Backup

- **RDS:** aktifkan *Automated backups* (default 7 hari). Sebelum perubahan besar, buat snapshot manual: RDS → database → **Actions → Take snapshot**.
- **S3:** aktifkan *Versioning* pada bucket jika ingin bisa mengembalikan file yang tertimpa atau terhapus.
- **Kode:** ada di GitHub. File `.env` **tidak** ada di GitHub; simpan salinannya di password manager.

## 18. Checklist keamanan

- [ ] `JWT_SECRET`, `ADMIN_EMAIL`, dan password admin sudah diganti dari nilai contoh.
- [ ] Akun lama `admin@example.com` tidak ada di database produksi (kalau pernah ter-seed, hapus lewat `psql`).
- [ ] Tidak ada access key AWS di server; hapus access key IAM user development di IAM.
- [ ] RDS: **Public access = No**, port 5432 hanya dari security group EC2.
- [ ] Security group EC2: port 22 hanya dari IP Anda, port 3000/4000/5432 tertutup.
- [ ] Bucket S3 tetap **Block Public Access = ON**; akses baca hanya lewat CloudFront.
- [ ] HTTPS aktif dan HTTP dialihkan ke HTTPS.
- [ ] `backend/.env` berizin `600` dan tidak ada di Git.
- [ ] Login admin dibatasi 5 percobaan per menit per IP; semua endpoint dibatasi 120 request per menit per IP.
- [ ] Aktifkan **AWS Budgets** dengan peringatan tagihan agar tidak ada biaya mengejutkan.

## 19. Troubleshooting

| Gejala | Kemungkinan penyebab | Solusi |
|---|---|---|
| Gambar `403 Access Denied` di CloudFront | **Origin path** terisi (mis. `/dev`) | Kosongkan Origin path di CloudFront, tunggu *Deployed* |
| Gambar 403, origin path kosong | Bucket policy salah, ID distribusi tidak cocok, atau origin tidak memakai OAC | Periksa Bagian 4.2–4.3; `Resource` harus berakhiran `/*` |
| Upload: `AccessDenied ... s3:PutObject` | IAM user/role belum punya izin | Pasang policy Bagian 5 pada role (atau user saat development) |
| Upload gagal di browser, tanpa pesan jelas / `CORS` di Console | CORS bucket tidak memuat domain Anda | Bagian 14 |
| Upload ditolak dengan error checksum | SDK menyisipkan checksum ke presigned URL | Sudah diatasi di kode (`requestChecksumCalculation: 'WHEN_REQUIRED'`); pastikan kode terbaru ter-deploy |
| `psql`/Prisma timeout ke RDS | Security group RDS tidak menerima 5432 dari EC2; beda VPC | Tambah aturan inbound 5432 dari security group EC2; pastikan satu VPC |
| `password authentication failed` | Password salah atau memakai token IAM | Pakai user `cvapp` + password biasa; cek Secrets Manager jika password master dikelola AWS |
| `prisma migrate deploy` gagal: `permission denied` | Database bukan milik `cvapp` | `ALTER DATABASE cv OWNER TO cvapp;` sebagai master |
| `next build`: `Killed` / `heap out of memory` | Memori habis | Pastikan swap aktif (`free -h`); pakai `NODE_OPTIONS=--max-old-space-size=1536` |
| `next build` gagal: `fetch failed` / `ECONNREFUSED` | `cv-api` belum berjalan saat build | `pm2 start ... --only cv-api` dulu, lalu build |
| `502 Bad Gateway` dari Nginx | Proses Node mati | `pm2 status`, `pm2 logs cv-api --lines 50` |
| Login admin selalu gagal | Password di `.env` diganti setelah seed | Jalankan lagi `npx prisma db seed` di `backend/` |
| Login admin `429 Too Many Requests` | Batas 5 percobaan/menit terlampaui | Tunggu 1 menit |
| Foto baru belum muncul di situs | Cache data 60 detik | Tunggu atau muat ulang setelah 1 menit |
| Certbot gagal | DNS belum menunjuk ke Elastic IP, atau port 80 tertutup | Cek `nslookup` dan security group port 80 |
| Situs mati setelah reboot | PM2 belum diatur agar start otomatis | `pm2 startup` (jalankan perintah yang dicetak), lalu `pm2 save` |

### Perintah berguna

```bash
pm2 status                         # status proses
pm2 logs cv-api --lines 100        # log backend
pm2 logs cv-web --lines 100        # log frontend
pm2 reload all                     # muat ulang tanpa downtime
sudo nginx -t && sudo systemctl reload nginx
sudo tail -n 50 /var/log/nginx/error.log
df -h /                            # sisa disk
free -h                            # memori & swap
```

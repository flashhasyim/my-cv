-- Data: isi deskripsi project CS agent dan muatmuat yang dibuat lewat admin hanya dengan judul.
-- Hanya kolom kosong yang diisi; isi yang sudah ditulis di admin tidak ditimpa.

UPDATE "Project" SET
  -- Judul ID yang masih salinan judul EN (atau dengan tanda kutip nyasar) diganti versi Indonesia
  "titleId" = CASE WHEN btrim("titleId", ' "') IN ('', "titleEn") THEN 'AI Customer Service Agent & Dashboard Chat' ELSE "titleId" END,
  "bulletsEn" = CASE WHEN COALESCE(cardinality("bulletsEn"), 0) = 0 THEN ARRAY[
    'AI customer service agent for MuatParts on WhatsApp that answers price and product questions using catalog data and versioned playbooks.',
    'Dashboard for monitoring response time, agent workload, sales funnel, and AI-labelled conversations, with a shared inbox and follow-up reminders.'
  ] ELSE "bulletsEn" END,
  "bulletsId" = CASE WHEN COALESCE(cardinality("bulletsId"), 0) = 0 THEN ARRAY[
    'AI customer service agent MuatParts di WhatsApp yang menjawab pertanyaan harga dan produk berdasarkan data katalog dan playbook berversi.',
    'Dashboard untuk memantau kecepatan respons, beban agent, funnel penjualan, dan percakapan berlabel AI, lengkap dengan inbox bersama dan pengingat follow-up.'
  ] ELSE "bulletsId" END,
  "techs" = CASE WHEN COALESCE(cardinality("techs"), 0) = 0 THEN ARRAY['LLM', 'WhatsApp', 'Mekari Qontak'] ELSE "techs" END
WHERE "titleEn" = 'AI Customer Service Agent & Chat Dashboard';

UPDATE "Project" SET
  -- Judul ID yang masih salinan judul EN (atau dengan tanda kutip nyasar) diganti versi Indonesia
  "titleId" = CASE WHEN btrim("titleId", ' "') IN ('', "titleEn") THEN 'E-commerce muatmuat & MuatParts' ELSE "titleId" END,
  "bulletsEn" = CASE WHEN COALESCE(cardinality("bulletsEn"), 0) = 0 THEN ARRAY[
    'REST APIs and payment integration for the muatmuat logistics and spare-parts marketplace.',
    'Built and optimized the muatparts PLUS storefront with Next.js, including SEO.'
  ] ELSE "bulletsEn" END,
  "bulletsId" = CASE WHEN COALESCE(cardinality("bulletsId"), 0) = 0 THEN ARRAY[
    'REST API dan integrasi pembayaran untuk marketplace logistik dan suku cadang muatmuat.',
    'Membangun dan mengoptimalkan storefront muatparts PLUS dengan Next.js, termasuk SEO.'
  ] ELSE "bulletsId" END,
  "techs" = CASE WHEN COALESCE(cardinality("techs"), 0) = 0 THEN ARRAY['Next.js', 'REST API', 'Midtrans', 'BCA QRIS'] ELSE "techs" END
WHERE "titleEn" = 'muatmuat & MuatParts E-commerce';

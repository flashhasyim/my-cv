-- Data: tambah project CS agent dan muatmuat ke database yang sudah berisi project.
-- Database kosong dilewati karena diisi oleh prisma/seed.ts; judul yang sudah ada tidak digandakan.
INSERT INTO "Project" ("titleEn", "titleId", "bulletsEn", "bulletsId", "techs", "order")
SELECT
  'AI Customer Service Agent & Chat Dashboard',
  'AI Customer Service Agent & Dashboard Chat',
  ARRAY[
    'AI customer service agent for MuatParts on WhatsApp that answers price and product questions using catalog data and versioned playbooks.',
    'Dashboard for monitoring response time, agent workload, sales funnel, and AI-labelled conversations, with a shared inbox and follow-up reminders.'
  ],
  ARRAY[
    'AI customer service agent MuatParts di WhatsApp yang menjawab pertanyaan harga dan produk berdasarkan data katalog dan playbook berversi.',
    'Dashboard untuk memantau kecepatan respons, beban agent, funnel penjualan, dan percakapan berlabel AI, lengkap dengan inbox bersama dan pengingat follow-up.'
  ],
  ARRAY['LLM', 'WhatsApp', 'Mekari Qontak'],
  (SELECT MAX("order") + 1 FROM "Project")
WHERE EXISTS (SELECT 1 FROM "Project")
  AND NOT EXISTS (SELECT 1 FROM "Project" WHERE "titleEn" = 'AI Customer Service Agent & Chat Dashboard');

INSERT INTO "Project" ("titleEn", "titleId", "bulletsEn", "bulletsId", "techs", "order")
SELECT
  'muatmuat & MuatParts E-commerce',
  'E-commerce muatmuat & MuatParts',
  ARRAY[
    'REST APIs and payment integration for the muatmuat logistics and spare-parts marketplace.',
    'Built and optimized the muatparts PLUS storefront with Next.js, including SEO.'
  ],
  ARRAY[
    'REST API dan integrasi pembayaran untuk marketplace logistik dan suku cadang muatmuat.',
    'Membangun dan mengoptimalkan storefront muatparts PLUS dengan Next.js, termasuk SEO.'
  ],
  ARRAY['Next.js', 'REST API', 'Midtrans', 'BCA QRIS'],
  (SELECT MAX("order") + 1 FROM "Project")
WHERE EXISTS (SELECT 1 FROM "Project")
  AND NOT EXISTS (SELECT 1 FROM "Project" WHERE "titleEn" = 'muatmuat & MuatParts E-commerce');

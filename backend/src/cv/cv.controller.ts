import { Controller, Get, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Controller('cv')
export class CvController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Seluruh data CV (kedua bahasa) dalam satu respons; frontend memilih bahasa. */
  @Get()
  async get() {
    const byOrder = { orderBy: [{ order: 'asc' as const }, { id: 'asc' as const }] };
    const [profile, experiences, educations, skillGroups, projects, languages] =
      await Promise.all([
        this.prisma.profile.findUnique({ where: { id: 1 } }),
        this.prisma.experience.findMany(byOrder),
        this.prisma.education.findMany(byOrder),
        this.prisma.skillGroup.findMany(byOrder),
        this.prisma.project.findMany(byOrder),
        this.prisma.language.findMany(byOrder),
      ]);
    if (!profile) throw new NotFoundException('Profil belum diisi');

    // Toleran terhadap env tanpa skema (d123.cloudfront.net) atau dengan trailing slash.
    const raw = (this.config.get<string>('ASSET_BASE_URL') ?? '').replace(/\/+$/, '');
    const base = raw && !/^https?:\/\//.test(raw) ? `https://${raw}` : raw;
    // Key berawalan "/" adalah file statis di frontend/public, bukan objek S3.
    const url = (key?: string | null) =>
      key ? (key.startsWith('/') ? key : `${base}/${key}`) : null;
    return {
      profile: {
        ...profile,
        photoUrl: url(profile.photoKey),
        cvPdfEnUrl: url(profile.cvPdfEnKey),
        cvPdfIdUrl: url(profile.cvPdfIdKey),
      },
      experiences,
      educations,
      skillGroups,
      projects: projects.map((p) => ({
        ...p,
        imageUrl: url(p.imageKey),
        screenshotUrls: p.screenshots.map(url),
      })),
      languages,
    };
  }
}

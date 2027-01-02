import { useTranslation } from 'react-i18next';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/infrastructure/ui/card';
import { Badge } from '@/shared/infrastructure/ui/badge';
import { Separator } from '@/shared/infrastructure/ui/separator';

const techKeys = ['start', 'd1', 'kv', 'r2', 'drizzle', 'auth', 'ui'] as const;

export function AboutPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <h1 className="mb-3 text-4xl font-bold tracking-tight">{t('about.title')}</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">{t('about.description')}</p>
      </div>

      <Separator />

      {/* Tech Stack */}
      <section>
        <h2 className="mb-2 text-2xl font-semibold tracking-tight">{t('about.techStack.title')}</h2>
        <p className="mb-6 text-muted-foreground">{t('about.techStack.description')}</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {techKeys.map((key) => (
            <Card key={key} className="border-border/50 bg-card/50 backdrop-blur">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    {t(`about.techStack.items.${key}.name`)}
                  </CardTitle>
                  <Badge variant="outline" className="text-xs">
                    {t(`about.techStack.items.${key}.category`)}
                  </Badge>
                </div>
                <CardDescription>{t(`about.techStack.items.${key}.description`)}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <Separator />

      {/* Mission */}
      <section className="rounded-2xl border border-border/50 bg-gradient-to-br from-card via-card to-primary/5 p-8">
        <h2 className="mb-3 text-2xl font-semibold tracking-tight">{t('about.mission.title')}</h2>
        <p className="text-lg text-muted-foreground">{t('about.mission.description')}</p>
      </section>

      <Separator />

      {/* Project Structure */}
      <section>
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">
          {t('about.projectStructure.title')}
        </h2>
        <Card className="border-border/50 bg-card/50 backdrop-blur">
          <CardContent className="pt-6">
            <pre className="overflow-x-auto rounded-lg bg-background/80 p-4 font-mono text-sm leading-relaxed text-muted-foreground">
              <code>{t('about.projectStructure.tree')}</code>
            </pre>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

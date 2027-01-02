import type { IUserRepository } from '../../domain/repositories/user.repository';
import { CacheKeys, type CacheManager } from '../../../cache/infrastructure/kv-cache';
import type { User } from '../../../db/schema';
import type { EmailService } from '../../../email/domain/types';
import { EmailTemplates } from '../../../email/application/templates';
import { mailSubject } from '../../../email/application/mail-i18n';
import { resolveMailLanguage } from '../../../email/application/mail-language';

export class DeleteUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly cacheManager: CacheManager,
    private readonly emailService: EmailService
  ) {}

  async execute(id: string): Promise<User | undefined> {
    const user = await this.userRepository.delete(id);

    if (user) {
      await Promise.all([
        this.cacheManager.invalidateUser(id),
        this.cacheManager.delete(CacheKeys.allUsers()),
      ]);

      try {
        const language = resolveMailLanguage(user.language);
        await this.emailService.sendEmail({
          to: user.email,
          subject: mailSubject(language, 'accountDeleted'),
          html: EmailTemplates.accountDeleted(user.name, language),
        });
      } catch (error) {
        console.error('Failed to send deletion email:', error);
      }
    }

    return user;
  }
}

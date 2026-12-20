import { UploadTenantFileUseCase } from './application/use-cases/upload-tenant-file.use-case';
import { ListTenantFilesUseCase } from './application/use-cases/list-tenant-files.use-case';
import { GetFileInfoUseCase } from './application/use-cases/get-file-info.use-case';
import { DownloadFileUseCase } from './application/use-cases/download-file.use-case';
import { DeleteFileUseCase } from './application/use-cases/delete-file.use-case';
import { UploadAvatarUseCase } from './application/use-cases/upload-avatar.use-case';
import { GetAvatarUseCase } from './application/use-cases/get-avatar.use-case';
import { DeleteAvatarUseCase } from './application/use-cases/delete-avatar.use-case';
import type { Env } from '../env';

export const getStorageUseCases = (env: Env) => {
    return {
        uploadTenantFile: new UploadTenantFileUseCase(env),
        listTenantFiles: new ListTenantFilesUseCase(env),
        getFileInfo: new GetFileInfoUseCase(env),
        downloadFile: new DownloadFileUseCase(env),
        deleteFile: new DeleteFileUseCase(env),
        uploadAvatar: new UploadAvatarUseCase(env),
        getAvatar: new GetAvatarUseCase(env),
        deleteAvatar: new DeleteAvatarUseCase(env),
    };
};

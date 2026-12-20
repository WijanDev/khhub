import { Context } from "hono";
import { UploadTenantFileUseCase } from "@storage/application/use-cases/upload-tenant-file.use-case";
import { ListTenantFilesUseCase } from "@storage/application/use-cases/list-tenant-files.use-case";
import { GetFileInfoUseCase } from "@storage/application/use-cases/get-file-info.use-case";
import { DownloadFileUseCase } from "@storage/application/use-cases/download-file.use-case";
import { DeleteFileUseCase } from "@storage/application/use-cases/delete-file.use-case";
import { UploadAvatarUseCase } from "@storage/application/use-cases/upload-avatar.use-case";
import { GetAvatarUseCase } from "@storage/application/use-cases/get-avatar.use-case";
import { DeleteAvatarUseCase } from "@storage/application/use-cases/delete-avatar.use-case";

export const getUseCases = (c: Context) => {
    return {
        uploadTenantFile: new UploadTenantFileUseCase(c.env),
        listTenantFiles: new ListTenantFilesUseCase(c.env),
        getFileInfo: new GetFileInfoUseCase(c.env),
        downloadFile: new DownloadFileUseCase(c.env),
        deleteFile: new DeleteFileUseCase(c.env),
        uploadAvatar: new UploadAvatarUseCase(c.env),
        getAvatar: new GetAvatarUseCase(c.env),
        deleteAvatar: new DeleteAvatarUseCase(c.env),
    };
};
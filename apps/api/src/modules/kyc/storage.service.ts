import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { get, put } from '@vercel/blob';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { timingSafeEqualHex } from '../../common/utils/crypto.util';

const ALLOWED_SIGNATURES: Array<{ mime: string; ext: string; match: (buf: Buffer) => boolean }> = [
  {
    mime: 'image/jpeg',
    ext: 'jpg',
    match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: 'image/png',
    ext: 'png',
    match: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    mime: 'application/pdf',
    ext: 'pdf',
    match: (b) => b.length >= 5 && b.subarray(0, 5).toString('ascii') === '%PDF-',
  },
];

type StorageDriver = 'local' | 'vercel_blob';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly driver: StorageDriver;
  private readonly baseDir: string = '';
  private readonly blobToken?: string;
  private readonly signingSecret: string;

  constructor(private readonly config: ConfigService) {
    const provider = this.config.get<string>('STORAGE_PROVIDER', 'local');
    const blobToken = this.config.get<string>('BLOB_READ_WRITE_TOKEN');

    if (provider === 'vercel_blob') {
      if (!blobToken) {
        throw new Error('BLOB_READ_WRITE_TOKEN is required when STORAGE_PROVIDER=vercel_blob');
      }
      this.driver = 'vercel_blob';
      this.blobToken = blobToken;
      this.logger.log('Using persistent Vercel Private Blob storage for KYC documents');
    } else if (process.env.VERCEL && blobToken) {
      this.driver = 'vercel_blob';
      this.blobToken = blobToken;
      this.logger.log('Serverless Vercel Blob token detected; using persistent Vercel Private Blob storage');
    } else {
      this.driver = 'local';
      this.baseDir = this.initLocalDirectory(this.config.get<string>('STORAGE_LOCAL_PATH', './uploads'));
    }

    this.signingSecret = this.config.getOrThrow<string>('COOKIE_SECRET');
  }

  private initLocalDirectory(rawPath: string): string {
    const configuredDir = path.resolve(process.cwd(), rawPath);
    const tmpFallbackDir = path.join(os.tmpdir(), 'tesla-invest-uploads');

    if (process.env.VERCEL && !configuredDir.startsWith(os.tmpdir())) {
      fs.mkdirSync(tmpFallbackDir, { recursive: true });
      this.logger.warn(`Serverless environment detected without Blob token; storing ephemeral files under ${tmpFallbackDir}`);
      return tmpFallbackDir;
    }

    try {
      fs.mkdirSync(configuredDir, { recursive: true });
      return configuredDir;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
        fs.mkdirSync(tmpFallbackDir, { recursive: true });
        this.logger.warn(`Read-only filesystem at ${configuredDir}; falling back to ${tmpFallbackDir}`);
        return tmpFallbackDir;
      }
      throw err;
    }
  }

  detectSafeMime(buffer: Buffer): { mime: string; ext: string } {
    for (const sig of ALLOWED_SIGNATURES) {
      if (sig.match(buffer)) {
        return { mime: sig.mime, ext: sig.ext };
      }
    }
    throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: 'Unsupported or invalid file content. Only valid JPEG, PNG, and PDF files are allowed.',
    });
  }

  async savePrivateFile(folder: string, buffer: Buffer): Promise<{ fileKey: string; mimeType: string }> {
    const maxBytes = 10 * 1024 * 1024; // 10MB
    if (!buffer || buffer.length === 0) {
      throw new BadRequestException('File cannot be empty');
    }
    if (buffer.length > maxBytes) {
      throw new BadRequestException('File exceeds maximum allowed size of 10MB');
    }

    const detected = this.detectSafeMime(buffer);
    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeFolder) {
      throw new BadRequestException('Invalid storage folder');
    }

    const filename = `${uuidv4()}.${detected.ext}`;
    const fileKey = `${safeFolder}/${filename}`;

    if (this.driver === 'vercel_blob') {
      const blob = await put(fileKey, buffer, {
        access: 'private',
        contentType: detected.mime,
        addRandomSuffix: false,
        token: this.blobToken,
      });
      return { fileKey: blob.pathname, mimeType: detected.mime };
    }

    const dir = path.join(this.baseDir, safeFolder);
    fs.mkdirSync(dir, { recursive: true });
    await fs.promises.writeFile(path.join(this.baseDir, fileKey), buffer);

    return { fileKey, mimeType: detected.mime };
  }

  async readPrivateFile(fileKey: string): Promise<Buffer> {
    if (!fileKey || fileKey.includes('..') || path.isAbsolute(fileKey)) {
      throw new ForbiddenException('Invalid file path');
    }

    if (this.driver === 'vercel_blob') {
      const blobKey = fileKey.replace(/\\/g, '/').replace(/^\/+/, '');
      const result = await get(blobKey, {
        access: 'private',
        token: this.blobToken,
        useCache: false,
      });
      if (!result || result.statusCode !== 200 || !result.stream) {
        throw new NotFoundException('Stored document file not found');
      }
      return this.streamToBuffer(result.stream);
    }

    const normalized = path.normalize(fileKey).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.resolve(this.baseDir, normalized);
    if (!fullPath.startsWith(this.baseDir)) {
      throw new ForbiddenException('Invalid file path');
    }
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException('Stored document file not found');
    }
    return fs.promises.readFile(fullPath);
  }

  private async streamToBuffer(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
    const chunks: Uint8Array[] = [];
    for await (const chunk of stream as unknown as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  createSignedUrl(docId: string, ttlSeconds = 900): string {
    const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
    const sig = this.sign(docId, expires);
    const appUrl = this.config.get<string>('APP_URL', 'http://localhost:4000');
    return `${appUrl}/api/v1/kyc/documents/${docId}/download?expires=${expires}&sig=${sig}`;
  }

  verifySignedUrl(docId: string, expiresStr: string, sig: string): void {
    const expires = Number(expiresStr);
    if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) {
      throw new ForbiddenException('Signed document URL has expired');
    }
    const expected = this.sign(docId, expires);
    if (!sig || !timingSafeEqualHex(sig, expected)) {
      throw new ForbiddenException('Invalid signed document URL signature');
    }
  }

  private sign(docId: string, expires: number): string {
    return crypto
      .createHmac('sha256', this.signingSecret)
      .update(`${docId}:${expires}`)
      .digest('hex');
  }
}

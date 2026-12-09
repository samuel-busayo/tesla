import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { get, put } from '@vercel/blob';
import { StorageService } from './storage.service';

jest.mock('@vercel/blob', () => ({
  put: jest.fn(),
  get: jest.fn(),
}));

const VALID_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);

function mockConfig(values: Record<string, string | undefined>): ConfigService {
  return {
    get: jest.fn((key: string, fallback?: string) => values[key] ?? fallback),
    getOrThrow: jest.fn((key: string) => {
      const val = values[key];
      if (!val) throw new Error(`Missing ${key}`);
      return val;
    }),
  } as unknown as ConfigService;
}

describe('StorageService', () => {
  const originalVercel = process.env.VERCEL;
  let tempDir: string;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.VERCEL;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'storage-spec-'));
  });

  afterEach(() => {
    if (originalVercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = originalVercel;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('stores and reads files locally and signs/verifies download URLs', async () => {
    const service = new StorageService(
      mockConfig({
        STORAGE_PROVIDER: 'local',
        STORAGE_LOCAL_PATH: tempDir,
        COOKIE_SECRET: 'test-cookie-secret-value-1234',
        APP_URL: 'https://api.example.com',
      }),
    );

    const saved = await service.savePrivateFile('kyc', VALID_PNG);
    expect(saved.mimeType).toBe('image/png');
    expect(saved.fileKey).toMatch(/^kyc\/.+\.png$/);

    const readBack = await service.readPrivateFile(saved.fileKey);
    expect(readBack.equals(VALID_PNG)).toBe(true);

    const url = service.createSignedUrl('doc-123', 600);
    const parsed = new URL(url);
    expect(parsed.origin).toBe('https://api.example.com');
    service.verifySignedUrl('doc-123', parsed.searchParams.get('expires')!, parsed.searchParams.get('sig')!);
  });

  it('uses private Vercel Blob storage when STORAGE_PROVIDER=vercel_blob', async () => {
    (put as jest.Mock).mockResolvedValue({ pathname: 'kyc/mock-doc.png' });
    (get as jest.Mock).mockResolvedValue({
      statusCode: 200,
      stream: (async function* () {
        yield VALID_PNG;
      })(),
    });

    const service = new StorageService(
      mockConfig({
        STORAGE_PROVIDER: 'vercel_blob',
        BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_test_token',
        COOKIE_SECRET: 'test-cookie-secret-value-1234',
      }),
    );

    const saved = await service.savePrivateFile('kyc', VALID_PNG);
    expect(put).toHaveBeenCalledWith(
      expect.stringMatching(/^kyc\/.+\.png$/),
      VALID_PNG,
      expect.objectContaining({
        access: 'private',
        contentType: 'image/png',
        addRandomSuffix: false,
        token: 'vercel_blob_rw_test_token',
      }),
    );
    expect(saved).toEqual({ fileKey: 'kyc/mock-doc.png', mimeType: 'image/png' });

    const data = await service.readPrivateFile('kyc/mock-doc.png');
    expect(get).toHaveBeenCalledWith('kyc/mock-doc.png', {
      access: 'private',
      token: 'vercel_blob_rw_test_token',
      useCache: false,
    });
    expect(data.equals(VALID_PNG)).toBe(true);
  });

  it('auto-upgrades to Vercel Blob when running on Vercel with BLOB_READ_WRITE_TOKEN', async () => {
    process.env.VERCEL = '1';
    (put as jest.Mock).mockResolvedValue({ pathname: 'kyc/auto.png' });

    const service = new StorageService(
      mockConfig({
        STORAGE_PROVIDER: 'local',
        BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_auto',
        COOKIE_SECRET: 'test-cookie-secret-value-1234',
      }),
    );

    await service.savePrivateFile('kyc', VALID_PNG);
    expect(put).toHaveBeenCalledTimes(1);
  });

  it('throws NotFoundException when Vercel Blob object does not exist and blocks path traversal', async () => {
    (get as jest.Mock).mockResolvedValue(null);

    const service = new StorageService(
      mockConfig({
        STORAGE_PROVIDER: 'vercel_blob',
        BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_test_token',
        COOKIE_SECRET: 'test-cookie-secret-value-1234',
      }),
    );

    await expect(service.readPrivateFile('../secret')).rejects.toThrow(ForbiddenException);
    await expect(service.readPrivateFile('kyc/missing.png')).rejects.toThrow(NotFoundException);
  });

  it('fails fast if STORAGE_PROVIDER=vercel_blob without a token', () => {
    expect(
      () =>
        new StorageService(
          mockConfig({
            STORAGE_PROVIDER: 'vercel_blob',
            COOKIE_SECRET: 'test-cookie-secret-value-1234',
          }),
        ),
    ).toThrow('BLOB_READ_WRITE_TOKEN is required');
  });
});


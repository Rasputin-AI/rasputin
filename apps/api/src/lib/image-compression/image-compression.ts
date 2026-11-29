import { logger } from '~core/logger';

const DEFAULT_IMAGE_CONFIG = {
	maxWidth: 2048,
	maxHeight: 2048,
	quality: 90,
	minSizeForCompression: 500 * 1024, // 500KB
};

const inferMimeType = (fileName: string, mimeType?: string): string => {
	const extension = fileName.split('.').pop()?.toLowerCase();
	if (extension === 'heic' || extension === 'heif') {
		return 'image/heic';
	}
	return mimeType || 'application/octet-stream';
};

export interface ImageCompressionOptions {
	maxWidth?: number;
	maxHeight?: number;
	quality?: number;
}

export const compressAndConvertImage = async (
	fileBuffer: ArrayBuffer,
	fileName: string,
	contextId: string,
	originalMimeType?: string,
	options?: ImageCompressionOptions,
): Promise<{ buffer: Uint8Array; mimeType: string; extension: string }> => {
	const config = {
		...DEFAULT_IMAGE_CONFIG,
		...options,
	};

	let processedBuffer: Buffer;

	let effectiveMimeType = inferMimeType(fileName, originalMimeType);
	const isHeic = effectiveMimeType === 'image/heic' || effectiveMimeType === 'image/heif';
	let workingBuffer = new Uint8Array(fileBuffer);

	// Import on demand: sharp and heic-convert are native libs with high RSS. Loading them at
	// module scope would run on every API boot, even though only logo upload needs them.
	if (isHeic) {
		const { default: heicConvert } = await import('heic-convert');
		const convertedBuffer = await heicConvert({
			buffer: new Uint8Array(fileBuffer),
			format: 'JPEG',
			quality: 1.0,
		});
		workingBuffer = new Uint8Array(convertedBuffer);
		effectiveMimeType = 'image/jpeg';
	}

	const sharp = (await import('sharp')).default;
	const sharpInstanceOrig = sharp(workingBuffer, { failOn: 'none' });
	let sharpInstance = sharpInstanceOrig;
	let metadata: { width?: number; height?: number } | null = null;

	try {
		metadata = await sharpInstanceOrig.metadata();
	} catch (err) {
		logger.error('Image compression: failed to read metadata', contextId, {
			fileName,
			error: String(err),
		});
	}

	const width = metadata?.width;
	const height = metadata?.height;
	const hasDimensions = typeof width === 'number' && typeof height === 'number';

	const needsResize = hasDimensions && (width > config.maxWidth || height > config.maxHeight);

	const isSmallJpeg =
		effectiveMimeType === 'image/jpeg' && fileBuffer.byteLength < config.minSizeForCompression;

	const shouldSkipCompression = isSmallJpeg && hasDimensions && !needsResize;

	if (needsResize) {
		sharpInstance = sharpInstance.resize(config.maxWidth, config.maxHeight, {
			fit: 'inside',
			withoutEnlargement: true,
		});
	}

	try {
		if (shouldSkipCompression) {
			processedBuffer = Buffer.from(workingBuffer);
		} else {
			processedBuffer = await sharpInstance
				.rotate()
				.jpeg({ quality: config.quality, progressive: true })
				.toBuffer();
		}
	} catch (err) {
		logger.error('Image compression: sharp failed, falling back to original buffer', contextId, {
			fileName,
			error: String(err),
		});
		processedBuffer = Buffer.from(workingBuffer);
	}
	const outputMimeType = 'image/jpeg';
	const outputExtension = 'jpg';

	const compressionRatio = fileBuffer.byteLength / processedBuffer.length;

	logger.debug(`Image processed`, contextId, {
		originalSize: `${(fileBuffer.byteLength / 1024 / 1024).toFixed(2)}MB`,
		compressedSize: `${(processedBuffer.length / 1024 / 1024).toFixed(2)}MB`,
		compressionRatio: `${compressionRatio.toFixed(1)}x compression`,
	});

	return {
		buffer: new Uint8Array(processedBuffer),
		mimeType: outputMimeType,
		extension: outputExtension,
	};
};

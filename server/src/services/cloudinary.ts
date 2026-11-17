import { v2 as cloudinary } from 'cloudinary';

export function cloudUploadsEnabled(): boolean {
  return process.env.UPLOAD_STORAGE === 'cloudinary';
}

function client() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error('Cloudinary upload credentials are required');
  }
  cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });
  return cloudinary;
}

export async function uploadCloudImage(bytes: Buffer, filename: string): Promise<string> {
  const publicId = `civic-sense/${filename.replace(/\.[^.]+$/, '')}`;
  return new Promise((resolve, reject) => {
    client().uploader.upload_stream({ public_id: publicId, resource_type: 'image', overwrite: false }, (error, result) => {
      if (error || !result) reject(new Error('Cloud image upload failed'));
      else resolve(result.secure_url);
    }).end(bytes);
  });
}

// Only accept untransformed evidence URLs in this application's configured cloud.
export function cloudEvidenceId(url: string): string | undefined {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloud || !cloudUploadsEnabled()) return undefined;
  const prefix = `https://res.cloudinary.com/${cloud}/image/upload/`;
  if (!url.startsWith(prefix)) return undefined;
  const match = /^v[0-9]+\/(civic-sense\/evidence-[a-f0-9-]+)\.(?:jpg|png|webp)$/.exec(url.slice(prefix.length));
  return match?.[1];
}

export async function verifyCloudEvidence(url: string): Promise<string> {
  const id = cloudEvidenceId(url);
  if (!id) throw new Error('Invalid cloud evidence URL');
  const resource = await client().api.resource(id, { resource_type: 'image', type: 'upload' });
  if (resource.secure_url !== url) throw new Error('Evidence asset does not match');
  return url;
}

export function signCloudUpload(prefix: 'issue' | 'evidence', id: string) {
  const sdk = client();
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: `civic-sense/${prefix}-${id}`,
    overwrite: false,
    allowed_formats: prefix === 'evidence' ? 'jpg,png,webp' : 'jpg,png,webp,gif',
  };
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${sdk.config().cloud_name}/image/upload`,
    fields: { ...params, api_key: sdk.config().api_key!, signature: sdk.utils.api_sign_request(params, sdk.config().api_secret!) },
  };
}

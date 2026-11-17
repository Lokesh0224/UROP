import axios from 'axios';

type UploadTicket = { direct: false } | {
  direct: true;
  uploadUrl: string;
  fields: Record<string, string | number | boolean>;
};

export async function directCloudUpload(file: File, endpoint: string, maxBytes: number): Promise<string | undefined> {
  if (file.size > maxBytes) throw new Error(`Photo must be ${maxBytes / 1024 / 1024} MB or smaller.`);
  const token = localStorage.getItem('civic_token');
  const { data } = await axios.post<UploadTicket>(endpoint, {}, {
    headers: { Authorization: token ? `Bearer ${token}` : '' },
  });
  if (!data.direct) return undefined;
  const body = new FormData();
  for (const [key, value] of Object.entries(data.fields)) body.append(key, String(value));
  body.append('file', file);
  // Cloudinary receives the signed ticket and image, never the app session token.
  const response = await axios.post<{ secure_url: string }>(data.uploadUrl, body);
  if (!response.data.secure_url?.startsWith('https://')) throw new Error('Photo upload returned no image URL.');
  return response.data.secure_url;
}

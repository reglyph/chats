import { isUtf8 } from 'node:buffer';
import { ApiError } from './store.mjs';

export const filePolicy = {
  accept: ['image/png', 'image/jpeg', 'text/plain'],
  maxBytes: 2 * 1024 * 1024,
};

// Lightweight format checks for the loopback fixture. No image decoding here.
function matchesType(data, type) {
  if (type === 'text/plain') return isUtf8(data) && !data.includes(0);
  if (type === 'image/png') {
    return (
      data.length > 57 &&
      data
        .subarray(0, 16)
        .equals(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')) &&
      data.readUInt32BE(16) > 0 &&
      data.readUInt32BE(20) > 0 &&
      data.includes('IDAT', 33) &&
      data.subarray(-12).equals(Buffer.from('0000000049454e44ae426082', 'hex'))
    );
  }
  return (
    type === 'image/jpeg' &&
    data.length > 32 &&
    data.readUInt16BE() === 0xffd8 &&
    data[2] === 0xff &&
    data.includes(Buffer.from([0xff, 0xda])) &&
    data.readUInt16BE(data.length - 2) === 0xffd9
  );
}

export async function readUpload(body, contentType, field) {
  let form;
  try {
    if (contentType?.toLowerCase().startsWith('multipart/form-data;')) {
      form = await new Response(body, {
        headers: { 'Content-Type': contentType },
      }).formData();
    }
  } catch {
    // A malformed multipart body and a wrong field share the same response.
  }
  const file = form?.get(field);
  if (!(file instanceof File) || [...form.keys()].length !== 1) {
    throw new ApiError(400, 'EXPECTED_ONE_FILE');
  }
  if (file.size > filePolicy.maxBytes)
    throw new ApiError(413, 'FILE_TOO_LARGE');
  const { name, type } = file;
  if (
    !file.size ||
    !name.trim() ||
    name.length > 255 ||
    /[\\/\p{Cc}\p{Cf}]/u.test(name) ||
    name === '.' ||
    name === '..'
  ) {
    throw new ApiError(400, 'INVALID_FILE');
  }
  const data = Buffer.from(await file.arrayBuffer());
  if (!filePolicy.accept.includes(type) || !matchesType(data, type)) {
    throw new ApiError(415, 'UNSUPPORTED_FILE');
  }
  return { data, name, type };
}

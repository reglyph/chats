import { isUtf8 } from 'node:buffer';
import { ApiError } from './store.mjs';
import { extensions, filePolicy } from './filePolicy.mjs';

// Lightweight format checks for the loopback fixture. No image decoding here.
function matchesType(data, type) {
  if (type.startsWith('text/')) return isUtf8(data) && !data.includes(0);
  if (type === 'image/gif') {
    return (
      data.length >= 14 &&
      ['GIF87a', 'GIF89a'].includes(data.toString('latin1', 0, 6)) &&
      data.readUInt16LE(6) > 0 &&
      data.readUInt16LE(8) > 0 &&
      data.at(-1) === 0x3b
    );
  }
  if (type === 'image/webp') {
    return (
      data.length >= 20 &&
      data.toString('latin1', 0, 4) === 'RIFF' &&
      data.readUInt32LE(4) === data.length - 8 &&
      /^WEBPVP8[ LX]$/.test(data.toString('latin1', 8, 16))
    );
  }
  if (type === 'application/pdf') {
    return (
      data.toString('latin1', 0, 5) === '%PDF-' &&
      data.subarray(-1024).includes('%%EOF')
    );
  }
  if (['doc', 'xls', 'ppt'].includes(extensions[type])) {
    return (
      data.length >= 512 &&
      data.subarray(0, 8).equals(Buffer.from('d0cf11e0a1b11ae1', 'hex'))
    );
  }
  if (['zip', 'docx', 'xlsx', 'pptx'].includes(extensions[type])) {
    const zip =
      data.length >= 22 &&
      data.readUInt32LE(0) === 0x04034b50 &&
      data.subarray(-65557).includes(Buffer.from('504b0506', 'hex'));
    if (!zip || extensions[type] === 'zip') return zip;
    const main = {
      docx: 'word/document.xml',
      xlsx: 'xl/workbook.xml',
      pptx: 'ppt/presentation.xml',
    };
    return (
      data.includes('[Content_Types].xml') &&
      data.includes(main[extensions[type]])
    );
  }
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

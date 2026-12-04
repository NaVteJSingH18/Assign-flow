const { createClient } = require('@supabase/supabase-js');

const BUCKET = process.env.SUPABASE_BUCKET || 'submissions';

// Lazily create the Supabase admin client using server-only credentials
function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || url.includes('your-project-id')) {
    throw new Error(
      'Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.'
    );
  }

  return createClient(url, serviceKey);
}

/**
 * Uploads a file buffer to the private Supabase bucket.
 * @param {Buffer} fileBuffer - File bytes from multer memoryStorage
 * @param {string} filePath - Path inside the bucket
 * @param {string} contentType - MIME type of the file
 */
async function uploadFile(fileBuffer, filePath, contentType) {
  const supabase = getSupabaseClient();

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, fileBuffer, {
      contentType,
      upsert: false,
    });

  if (error) {
    throw new Error('Failed to upload file to storage: ' + error.message);
  }

  return filePath;
}

/**
 * Deletes an existing file from the private Supabase bucket.
 * @param {string} filePath - Path inside the bucket
 */
async function deleteFile(filePath) {
  if (!filePath) return;

  const supabase = getSupabaseClient();
  const { error } = await supabase.storage.from(BUCKET).remove([filePath]);

  if (error) {
    throw new Error('Failed to delete file from storage: ' + error.message);
  }
}

/**
 * Generates a temporary signed download URL valid for expiresIn seconds (default 60s).
 * @param {string} filePath - Path inside the bucket
 * @param {number} expiresIn - Expiration time in seconds
 */
async function getSignedUrl(filePath, expiresIn = 60) {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, expiresIn);

  if (error || !data?.signedUrl) {
    throw new Error(
      'Failed to create download link: ' + (error?.message || 'Unknown error')
    );
  }

  return data.signedUrl;
}

module.exports = {
  upload: uploadFile,
  delete: deleteFile,
  uploadFile,
  deleteFile,
  getSignedUrl,
};

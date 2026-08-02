import { supabase } from '../lib/supabase';

export type StorageBucket =
  | 'public-assets'
  | 'book-files'
  | 'article-files'
  | 'training-files'
  | 'manuscripts';

export async function uploadAdminFile(bucket: StorageBucket, file: File, folder = 'uploads') {
  const ext = file.name.split('.').pop() ?? 'bin';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: false,
    contentType: file.type,
  });

  if (error) throw error;

  if (bucket === 'public-assets' || bucket === 'training-files') {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return { path, url: data.publicUrl };
  }

  return { path, url: path };
}

export async function resolveDownloadPath(
  resourceType: 'book' | 'article',
  resourceId: string
): Promise<{ bucket: StorageBucket; path: string; bookId?: string }> {
  if (resourceType === 'book') {
    const { data, error } = await supabase
      .from('books')
      .select('download_url')
      .eq('id', resourceId)
      .single();
    if (error || !data?.download_url) throw new Error('Book file not found');
    return { bucket: 'book-files', path: data.download_url as string, bookId: resourceId };
  }

  const { data, error } = await supabase
    .from('articles')
    .select('pdf_url')
    .eq('id', resourceId)
    .single();
  if (error || !data?.pdf_url) throw new Error('Article file not found');
  return { bucket: 'article-files', path: data.pdf_url as string };
}

export async function downloadResource(
  resourceType: 'book' | 'article',
  resourceId: string
) {
  const { bucket, path, bookId } = await resolveDownloadPath(resourceType, resourceId);
  const url = await getDownloadUrl(bucket, path, {
    bookId,
    resourceType,
  });
  window.open(url, '_blank');
}

export async function getDownloadUrl(
  bucket: StorageBucket,
  path: string,
  options?: { bookId?: string; resourceType?: 'book' | 'article' | 'training' }
) {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  const { data, error } = await supabase.functions.invoke('get-download-url', {
    body: { bucket, path, ...options },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data.url as string;
}

export function storagePathFromUrl(url: string, bucket: StorageBucket): string | null {
  if (!url || url.startsWith('http')) return null;
  return url;
}

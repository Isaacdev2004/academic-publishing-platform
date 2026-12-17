import { supabase } from '../lib/supabase';
import { mapProfile } from '../lib/mappers';
import { Book, UserRole } from '../types';

export async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return mapProfile(data);
}

export async function ensureUserProfile(authUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}) {
  const existing = await fetchProfile(authUser.id);
  if (existing) return existing;

  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: authUser.id,
      name:
        (authUser.user_metadata?.name as string | undefined) ??
        authUser.email?.split('@')[0] ??
        'User',
      email: authUser.email ?? '',
      institution: (authUser.user_metadata?.institution as string | undefined) ?? '',
      role: (authUser.user_metadata?.role as UserRole | undefined) ?? 'reader',
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      const profile = await fetchProfile(authUser.id);
      if (profile) return profile;
    }
    throw error;
  }
  return mapProfile(data);
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
  userId?: string;
}) {
  const { error } = await supabase.from('contact_messages').insert({
    name: payload.name,
    email: payload.email,
    subject: payload.subject,
    message: payload.message,
    user_id: payload.userId ?? null,
  });

  if (error) throw error;
}

export async function submitManuscript(payload: {
  title: string;
  authors: string;
  institution: string;
  email: string;
  abstract: string;
  keywords: string[];
  fileUrl?: string;
  userId?: string;
  paymentStatus?: 'not_required' | 'awaiting_verification' | 'paid' | 'rejected';
}) {
  const { data, error } = await supabase
    .from('manuscript_submissions')
    .insert({
      title: payload.title,
      authors: payload.authors,
      institution: payload.institution,
      email: payload.email,
      abstract: payload.abstract,
      keywords: payload.keywords,
      file_url: payload.fileUrl ?? null,
      user_id: payload.userId ?? null,
      payment_status: payload.paymentStatus ?? 'not_required',
    })
    .select('id')
    .single();

  if (error) throw error;
  return data.id as string;
}

export async function uploadManuscriptFile(userId: string, file: File) {
  const ext = file.name.split('.').pop() ?? 'pdf';
  const path = `${userId}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('manuscripts')
    .upload(path, file, { upsert: false });

  if (uploadError) throw uploadError;

  return path;
}

export async function registerForTraining(userId: string, eventId: string) {
  const { error } = await supabase.from('training_registrations').insert({
    user_id: userId,
    event_id: eventId,
  });

  if (error) throw error;
}

export async function fetchTrainingRegistrations(userId: string) {
  const { data, error } = await supabase
    .from('training_registrations')
    .select('event_id')
    .eq('user_id', userId);

  if (error) throw error;
  return (data ?? []).map((row) => row.event_id as string);
}

export async function createOrder(
  userId: string,
  books: { book: Book; quantity: number }[],
  paymentMethod: string
) {
  const totalAmount = books.reduce(
    (sum, item) => sum + item.book.price * item.quantity,
    0
  );
  const orderId = `ORD-${Date.now()}`;

  const { error: orderError } = await supabase.from('orders').insert({
    id: orderId,
    user_id: userId,
    total_amount: totalAmount,
    payment_method: paymentMethod,
    status: 'delivered',
  });

  if (orderError) throw orderError;

  const orderItems = books.map((item) => ({
    order_id: orderId,
    book_id: item.book.id,
    quantity: item.quantity,
    unit_price: item.book.price,
  }));

  const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
  if (itemsError) throw itemsError;

  for (const item of books) {
    await recordDownload(userId, item.book.title, 'book', item.book.id);
  }

  return orderId;
}

export async function recordDownload(
  userId: string,
  title: string,
  resourceType: 'journal' | 'book' | 'article',
  resourceId?: string
) {
  const { error } = await supabase.from('user_downloads').insert({
    user_id: userId,
    title,
    resource_type: resourceType,
    resource_id: resourceId ?? null,
  });

  if (error) throw error;
}

export async function fetchUserDashboardData(userId: string) {
  const [downloadsRes, manuscriptsRes, ordersRes] = await Promise.all([
    supabase
      .from('user_downloads')
      .select('*')
      .eq('user_id', userId)
      .order('downloaded_at', { ascending: false }),
    supabase
      .from('manuscript_submissions')
      .select('*')
      .eq('user_id', userId)
      .order('submitted_date', { ascending: false }),
    supabase
      .from('orders')
      .select('*, order_items(*, books(title))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  if (downloadsRes.error) throw downloadsRes.error;
  if (manuscriptsRes.error) throw manuscriptsRes.error;
  if (ordersRes.error) throw ordersRes.error;

  return {
    downloads: downloadsRes.data ?? [],
    manuscripts: manuscriptsRes.data ?? [],
    orders: ordersRes.data ?? [],
  };
}

export async function signUp(
  name: string,
  email: string,
  password: string,
  institution: string,
  role: UserRole
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name, institution, role },
    },
  });

  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

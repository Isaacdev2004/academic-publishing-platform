import { supabase } from '../lib/supabase';
import { mapProfile } from '../lib/mappers';
import { User, UserRole } from '../types';

export interface AccountStats {
  total: number;
  readers: number;
  authors: number;
  admins: number;
}

export async function fetchAllAccounts(): Promise<User[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapProfile);
}

export async function fetchAccountStats(): Promise<AccountStats> {
  const { data, error } = await supabase.from('profiles').select('role');

  if (error) throw error;

  const roles = (data ?? []).map((row) => row.role as UserRole);
  return {
    total: roles.length,
    readers: roles.filter((r) => r === 'reader').length,
    authors: roles.filter((r) => r === 'author').length,
    admins: roles.filter((r) => r === 'admin').length,
  };
}

export async function updateAccount(
  userId: string,
  updates: { name?: string; institution?: string; role?: UserRole }
): Promise<User> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      ...(updates.name !== undefined && { name: updates.name }),
      ...(updates.institution !== undefined && { institution: updates.institution }),
      ...(updates.role !== undefined && { role: updates.role }),
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return mapProfile(data);
}

export async function searchAccounts(query: string): Promise<User[]> {
  const accounts = await fetchAllAccounts();
  const lowerQuery = query.toLowerCase().trim();
  if (!lowerQuery) return accounts;

  return accounts.filter(
    (account) =>
      account.name.toLowerCase().includes(lowerQuery) ||
      account.email.toLowerCase().includes(lowerQuery) ||
      account.institution.toLowerCase().includes(lowerQuery)
  );
}

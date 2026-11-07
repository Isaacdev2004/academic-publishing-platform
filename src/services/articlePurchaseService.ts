import { supabase } from '../lib/supabase';

export async function userHasArticleAccess(userId: string, articleId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('article_purchases')
    .select('id')
    .eq('user_id', userId)
    .eq('article_id', articleId)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

export async function purchaseArticleAccess(
  userId: string,
  articleId: string,
  amount: number
): Promise<void> {
  const { error } = await supabase.from('article_purchases').insert({
    user_id: userId,
    article_id: articleId,
    amount,
  });
  if (error && error.code !== '23505') throw error;
}

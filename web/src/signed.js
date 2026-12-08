export async function signedMap(supabase, paths) {
  const uniq = [...new Set(paths.filter(Boolean))];
  if (!uniq.length) return {};
  const { data } = await supabase.storage.from("wardrobe").createSignedUrls(uniq, 3600);
  const m = {};
  (data || []).forEach((d) => { if (d.path && d.signedUrl) m[d.path] = d.signedUrl; });
  return m;
}

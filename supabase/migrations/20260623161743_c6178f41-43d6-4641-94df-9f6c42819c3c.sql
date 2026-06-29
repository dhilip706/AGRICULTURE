
CREATE POLICY "users read own folder animal" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='animal-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users write own folder animal" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='animal-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users update own folder animal" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id='animal-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users delete own folder animal" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id='animal-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "users read own folder profile" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='profile-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users write own folder profile" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='profile-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users update own folder profile" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id='profile-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users delete own folder profile" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id='profile-images' AND auth.uid()::text = (storage.foldername(name))[1]);

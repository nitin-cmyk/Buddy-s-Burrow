-- Let admins delete files in the course-assets bucket.
-- Without a DELETE policy every storage.remove() from the admin UI silently
-- deleted nothing, so replaced covers and removed topic images piled up.
drop policy if exists "Admins can delete course assets" on storage.objects;

create policy "Admins can delete course assets"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'course-assets'
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

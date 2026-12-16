import type { SupabaseClient } from "@supabase/supabase-js";

export const AVATAR_BUCKET = "private-avatars";
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateAvatar(file: Pick<File, "type" | "size">): string | null {
  if (!allowedTypes.has(file.type)) return "กรุณาเลือกรูป JPEG, PNG หรือ WebP";
  if (file.size === 0 || file.size > AVATAR_MAX_BYTES) {
    return "รูปต้องมีขนาดมากกว่า 0 และไม่เกิน 2 MB";
  }
  return null;
}

async function updateAvatarPath(
  supabase: SupabaseClient,
  expectedPath: string | null,
  newPath: string | null,
) {
  const { error } = await supabase.rpc("set_my_avatar", {
    expected_path: expectedPath,
    new_path: newPath,
  });
  if (error) {
    throw new Error(`บันทึกโปรไฟล์ไม่สำเร็จ: ${error.message} กรุณาโหลดหน้าใหม่`);
  }
}

async function removeOldAvatar(supabase: SupabaseClient, path: string | null) {
  if (!path) return null;
  try {
    const { data, error } = await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    if (!error && data?.length === 1) return null;
  } catch {
    // The profile is already updated; report the cleanup failure to the user.
  }
  return "บันทึกการเปลี่ยนแปลงแล้ว แต่ลบไฟล์รูปเดิมไม่สำเร็จ กรุณาติดต่อผู้ดูแล";
}

export async function uploadAvatar(
  supabase: SupabaseClient,
  userId: string,
  previousPath: string | null,
  file: File,
  id: string,
) {
  const validationError = validateAvatar(file);
  if (validationError) throw new Error(validationError);

  const path = `${userId}/${id}`;
  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(`อัปโหลดรูปไม่สำเร็จ: ${error.message}`);

  // An RPC network failure can be ambiguous, so never delete the new object here.
  try {
    await updateAvatarPath(supabase, previousPath, path);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "บันทึกโปรไฟล์ไม่สำเร็จ";
    throw new Error(`${detail} ไฟล์ที่อัปโหลดอาจยังคงอยู่ในระบบ`);
  }
  const warning = await removeOldAvatar(supabase, previousPath);
  return { path, warning };
}

export async function deleteAvatar(supabase: SupabaseClient, previousPath: string) {
  await updateAvatarPath(supabase, previousPath, null);
  return removeOldAvatar(supabase, previousPath);
}

"use client";

import { Camera, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { AVATAR_BUCKET, deleteAvatar, uploadAvatar } from "@/lib/avatar";
import { createClient } from "@/lib/supabase/client";

type OverviewAvatarProps = {
  userId: string;
  userName: string;
  avatarPath: string | null;
  onAvatarChange: (path: string | null) => void;
};

export function OverviewAvatar({
  userId,
  userName,
  avatarPath,
  onAvatarChange,
}: OverviewAvatarProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!avatarPath) return;
    const path = avatarPath;
    let active = true;
    async function refreshUrl() {
      try {
        const { data, error } = await createClient()
          .storage.from(AVATAR_BUCKET)
          .createSignedUrl(path, 3600);
        if (error) throw error;
        if (active) {
          setUrl(data.signedUrl);
          setLoadError("");
        }
      } catch (error) {
        if (active) {
          setUrl(null);
          setLoadError(
            error instanceof Error
              ? `โหลดรูปโปรไฟล์ไม่สำเร็จ: ${error.message}`
              : "โหลดรูปโปรไฟล์ไม่สำเร็จ กรุณาลองใหม่",
          );
        }
      }
    }
    void refreshUrl();
    const timer = window.setInterval(refreshUrl, 50 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshUrl();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [avatarPath]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setSaving(true);
    setMessage("");
    setLoadError("");
    try {
      const result = await uploadAvatar(
        createClient(), userId, avatarPath, file, crypto.randomUUID(),
      );
      setUrl(null);
      onAvatarChange(result.path);
      setMessage(result.warning ?? "บันทึกรูปโปรไฟล์แล้ว");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "อัปโหลดรูปไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!avatarPath) return;
    setSaving(true);
    setMessage("");
    setLoadError("");
    try {
      const warning = await deleteAvatar(createClient(), avatarPath);
      setUrl(null);
      onAvatarChange(null);
      setMessage(warning ?? "ลบรูปโปรไฟล์แล้ว");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ลบรูปไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-start gap-3">
      <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#efe7ff] text-[18px] font-bold text-[#6d28d9]">
        {url ? (
          // Signed URLs must be requested directly, without a shared image optimizer.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={`รูปโปรไฟล์ ${userName}`}
            className="size-full object-cover"
            onError={() => {
              setUrl(null);
              setLoadError("โหลดรูปโปรไฟล์ไม่สำเร็จ กรุณาลองเปลี่ยนรูปหรือโหลดหน้าใหม่");
            }}
          />
        ) : (
          <span aria-hidden="true">{Array.from(userName).slice(0, 2).join("")}</span>
        )}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleUpload}
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e7defa] bg-white px-3 py-2 text-[13px] font-semibold text-[#6d28d9] hover:bg-[#faf8ff] disabled:opacity-60"
          >
            <Camera size={15} /> {saving ? "กำลังบันทึก..." : avatarPath ? "เปลี่ยนรูป" : "เพิ่มรูป"}
          </button>
          {avatarPath && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-[13px] font-medium text-[#89938c] hover:text-[#a64d3c] disabled:opacity-60"
            >
              <Trash2 size={15} /> ลบรูป
            </button>
          )}
        </div>
        <p className="mt-1 text-[12px] text-[#89938c]">JPEG, PNG หรือ WebP ไม่เกิน 2 MB</p>
        {message && <p role="status" className="mt-1 text-[12px] text-[#795a47]">{message}</p>}
        {loadError && <p role="alert" className="mt-1 text-[12px] text-[#a64d3c]">{loadError}</p>}
      </div>
    </div>
  );
}

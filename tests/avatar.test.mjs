import test from "node:test";
import assert from "node:assert/strict";
import { AVATAR_MAX_BYTES, deleteAvatar, uploadAvatar, validateAvatar } from "../src/lib/avatar.ts";

function client({ uploadError = null, rpcError = null, removeError = null, removeThrows = false } = {}) {
  const calls = [];
  return {
    calls,
    storage: {
      from(bucket) {
        assert.equal(bucket, "private-avatars");
        return {
          async upload(path, file, options) {
            calls.push(["upload", path, file.type, options]);
            return { error: uploadError };
          },
          async remove(paths) {
            calls.push(["remove", ...paths]);
            if (removeThrows) throw new Error("network");
            return { data: removeError ? null : [{ name: paths[0] }], error: removeError };
          },
        };
      },
    },
    async rpc(name, args) {
      calls.push(["rpc", name, args]);
      return { error: rpcError };
    },
  };
}

const image = new File(["image"], "photo.png", { type: "image/png" });

test("validates the type and exact size limits", () => {
  assert.equal(validateAvatar({ type: "image/jpeg", size: AVATAR_MAX_BYTES }), null);
  assert.ok(validateAvatar({ type: "image/jpeg", size: AVATAR_MAX_BYTES + 1 }));
  assert.ok(validateAvatar({ type: "image/png", size: 0 }));
  assert.ok(validateAvatar({ type: "image/svg+xml", size: 100 }));
});

test("replacing an avatar updates the reference before removing the old object", async () => {
  const supabase = client();
  const result = await uploadAvatar(supabase, "user", "user/old", image, "new");
  assert.deepEqual(result, { path: "user/new", warning: null });
  assert.deepEqual(supabase.calls.map((call) => call[0]), ["upload", "rpc", "remove"]);
  assert.deepEqual(supabase.calls[1][2], { expected_path: "user/old", new_path: "user/new" });
});

test("upload and reference failures do not remove the previous or potentially referenced object", async () => {
  const failedUpload = client({ uploadError: { message: "upload failed" } });
  await assert.rejects(uploadAvatar(failedUpload, "user", "user/old", image, "new"), /upload failed/);
  assert.deepEqual(failedUpload.calls.map((call) => call[0]), ["upload"]);

  const failedUpdate = client({ rpcError: { message: "conflict" } });
  await assert.rejects(uploadAvatar(failedUpdate, "user", "user/old", image, "new"), /conflict/);
  assert.deepEqual(failedUpdate.calls.map((call) => call[0]), ["upload", "rpc"]);
});

test("deletion clears the reference first and reports cleanup failures", async () => {
  const supabase = client({ removeThrows: true });
  const warning = await deleteAvatar(supabase, "user/old");
  assert.match(warning, /ลบไฟล์รูปเดิมไม่สำเร็จ/);
  assert.deepEqual(supabase.calls.map((call) => call[0]), ["rpc", "remove"]);
  assert.deepEqual(supabase.calls[0][2], { expected_path: "user/old", new_path: null });

  const failedUpdate = client({ rpcError: { message: "conflict" } });
  await assert.rejects(deleteAvatar(failedUpdate, "user/old"), /conflict/);
  assert.deepEqual(failedUpdate.calls.map((call) => call[0]), ["rpc"]);
});

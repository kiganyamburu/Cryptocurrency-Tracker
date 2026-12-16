import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthRequest(request);
    const { id } = await context.params;
    if (!id || id.length > 128) {
      return NextResponse.json(
        { error: "Invalid notification ID." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const colRef = db
      .collection("users")
      .doc(user.uid)
      .collection("notifications");

    if (id === "mark-all-read") {
      const unreadSnap = await colRef.where("read", "==", false).get();
      if (!unreadSnap.empty) {
        const batch = db.batch();
        for (const doc of unreadSnap.docs) {
          batch.update(doc.ref, { read: true });
        }
        await batch.commit();
      }
      return NextResponse.json({ updated: unreadSnap.size });
    }

    const docRef = colRef.doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json(
        { error: "Notification not found." },
        { status: 404 }
      );
    }

    await docRef.update({ read: true });
    return NextResponse.json({ id, read: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/notifications/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update notification." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthRequest(request);
    const { id } = await context.params;
    if (!id || id.length > 128) {
      return NextResponse.json(
        { error: "Invalid notification ID." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    await db
      .collection("users")
      .doc(user.uid)
      .collection("notifications")
      .doc(id)
      .delete();

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/notifications/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete notification." },
      { status: 500 }
    );
  }
}

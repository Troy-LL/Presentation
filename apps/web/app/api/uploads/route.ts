import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { resolveAppOrigin } from "@/lib/resolve-app-origin";
import { saveUpload } from "@/lib/upload-store";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are allowed" }, { status: 400 });
    }

    // Limit size to 50MB for local/self-hosted environments.
    // NOTE: Cloud platforms like Vercel have a hard 4.5MB limit for serverless functions
    // unless using a streaming upload or a special configuration.
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large (max 50MB)" }, { status: 400 });
    }

    // Check for Vercel Blob (Cloud Mode)
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(file.name, file, {
        access: "public",
        addRandomSuffix: true,
      });
      return NextResponse.json({ url: blob.url });
    }

    // Fallback: Local Memory Store (Local/Docker Mode)
    const buffer = Buffer.from(await file.arrayBuffer());
    const id = crypto.randomUUID();
    
    saveUpload(id, buffer, file.type, file.name);

    // Return the URL that can be used to fetch this file via our local API
    const origin = resolveAppOrigin(request.headers);
    const fileUrl = `${origin.replace(/\/$/, "")}/api/uploads/${id}`;

    return NextResponse.json({ id, url: fileUrl });
  } catch (error) {
    console.error("Upload failed:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

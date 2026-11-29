"use client";

import { useRef, useState } from "react";

interface ImageDropzoneProps {
  defaultUrl?: string;
}

export function ImageDropzone({ defaultUrl = "" }: ImageDropzoneProps) {
  const [imageUrl, setImageUrl] = useState(defaultUrl);
  const [previewSrc, setPreviewSrc] = useState(defaultUrl);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    setFileName(file.name);
    const localPreview = URL.createObjectURL(file);
    setPreviewSrc(localPreview);

    if (fileInputRef.current) {
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInputRef.current.files = dt.files;
    }
  };

  const handleUrlChange = (val: string) => {
    setImageUrl(val);
    setPreviewSrc(val);
    setFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`relative rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition ${
          isDragging
            ? "border-amber-500 bg-amber-50/80"
            : "border-slate-300 bg-slate-50 hover:border-amber-400 hover:bg-amber-50/30"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          name="imageFile"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />

        {previewSrc ? (
          <div className="space-y-2">
            <img
              src={previewSrc}
              alt="Попередній перегляд обкладинки"
              className="mx-auto max-h-56 rounded-xl object-cover shadow-sm border border-slate-200"
            />
            <p className="text-xs font-semibold text-slate-600">
              {fileName
                ? `📎 Обрано файл: ${fileName} (натисніть або перетягніть інший для заміни)`
                : "🖼️ Натисніть або перетягніть нове зображення, щоб замінити обкладинку"}
            </p>
          </div>
        ) : (
          <div className="py-4 space-y-1.5">
            <div className="text-3xl">🖼️</div>
            <p className="text-sm font-bold text-slate-800">
              Перетягніть обкладинку сюди або натисніть для вибору файлу
            </p>
            <p className="text-xs text-slate-500">
              Підтримуються JPG, PNG, WEBP або вставте пряме посилання нижче
            </p>
          </div>
        )}
      </div>

      <input
        type="url"
        name="image"
        value={imageUrl}
        onChange={(e) => handleUrlChange(e.target.value)}
        placeholder="Або вставте пряме посилання на зображення (https://...)"
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 focus:border-amber-400 focus:outline-none"
      />
    </div>
  );
}
